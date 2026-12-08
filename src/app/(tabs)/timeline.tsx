import { Tabs, useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Fragment, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated as NativeAnimated, BackHandler, LayoutAnimation, Platform, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppMotion } from '@/app-motion';
import { light, success } from '@/haptics';
import { space } from '@/theme';
import { useAppTheme } from '@/theme-context';
import { PressableScale } from '@/components/pressable-scale';
import { useNewReconstruction } from '@/hooks/use-new-reconstruction';
import { plainReason } from '@/components/display-text';
import { TimelineBuilding } from '@/components/timeline-building';
import { TimelineGuide, TimelineSummary } from '@/components/timeline-intro';
import { TransitionItem } from '@/components/transition-item';
import { ReconstructionChange } from '@/components/reconstruction-change';
import { Badge, Banner, Screen, ScreenBanner, tabBarBorderWidth, tabSlotHeight, TimelineRow, useStyles } from '@/components/lifecache-ui';
import { calendarTimeLabel, localClock } from '@/reconstruction/calendar-records';
import { explainGrouping, explainRecord } from '@/reconstruction/confidence';
import { formatDay, recordedClock } from '@/reconstruction/dates';
import { describeChanges, type SourceChange, type Timeline } from '@/reconstruction/exclusions';
import type { groupRecords } from '@/reconstruction/grouping';
import type { SourceRecord } from '@/reconstruction/records';
import { modelLoadMs } from '@/reconstruction/transition-model';
import { loadSampleDay, sampleDay } from '@/reconstruction/sample';
import { useSession } from '@/reconstruction/session';

let hasOpenedTimeline = false;
const actionSize = 56;
const actionGap = space.lg;
const tabBarHeight = tabSlotHeight + tabBarBorderWidth;
const exclusionDuration = 250;
const exclusionFadeOutDuration = 100;
const exclusionTransition = Platform.OS === 'android'
  ? { duration: exclusionDuration, update: { type: LayoutAnimation.Types.easeInEaseOut } }
  : LayoutAnimation.create(exclusionDuration, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity);
const readyFade = FadeIn.duration(200).reduceMotion(ReduceMotion.Never);
const entranceRowLimit = 6;

type BuildState =
  | { status: 'building' | 'error' }
  | { status: 'ready'; result: Timeline; baseline: Timeline; excluded: ReadonlySet<string>;
      change?: SourceChange; changes: string[]; fadeChangedRow?: boolean };

export default function TimelineScreen() {
  const { example, started } = useLocalSearchParams<{ example?: string; started?: string }>();
  const { state: { resetVersion } } = useSession();
  const { presentation } = useAppMotion();
  return <TimelineContent key={resetVersion + ':' + presentation.id + ':' + (started ?? example ?? 'day')} example={example} started={started} />;
}

function TimelineContent({ example, started }: { example?: string; started?: string }) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const startNewReconstruction = useNewReconstruction();
  const router = useRouter();
  const focused = useIsFocused();
  const { reduceMotion, presentation, beginTimelinePresentation } = useAppMotion();
  const [layoutMs, setLayoutMs] = useState<number>();
  const { state, dispatch, getTimeline, startDraft } = useSession();
  const { records, excludedIds, change } = state;
  const isSample = state.mode === 'sample';
  const [guideExpanded, setGuideExpanded] = useState(false);

  useFocusEffect(useCallback(() => {
    setGuideExpanded(!hasOpenedTimeline);
    hasOpenedTimeline = true;
  }, []));

  useFocusEffect(useCallback(() => {
    if (!isSample || Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      // Opening an example can leave Timeline without a previous route.
      if (router.canGoBack()) return false;
      router.navigate('/');
      return true;
    });
    return () => subscription.remove();
  }, [isSample, router]));
  const [build, setBuild] = useState<BuildState>({ status: 'building' });
  const [attempt, setAttempt] = useState(0);

  const completedChange = build.status === 'ready' ? build.change : undefined;
  const result = build.status === 'ready' ? build.result : undefined;
  const presented = useSyncExternalStore(presentation.subscribe, presentation.isClaimed, presentation.isClaimed);
  useLayoutEffect(() => {
    if (focused && result && records.length > 0 && presentation.claim()) void success();
  }, [focused, result, records.length, presentation]);

  const animateEntrance = focused && !presented && !completedChange && !reduceMotion;
  const confidenceByRecord = result ? explainGrouping(result) : undefined;

  const gapsAfter = new Map([...(result?.gaps.values() ?? [])].map((gap) => [gap.photos[0]?.id ?? gap.eventId, gap]));
  const building = records.length > 0 && (build.status === 'building' || (build.status === 'ready' && !focused && !presented));
  const { viewport, registerRow, getRowOpacity } = useTimelineRowEntrance(
    focused, !!result && !building && records.length > 0, change, reduceMotion, insets.top, insets.bottom,
  );

  const publishBuild = useEffectEvent((next: Extract<BuildState, { status: 'ready' }>) => {
    if (build.status !== 'ready' || !next.change || next.change === build.change || reduceMotion) {
      setBuild(next);
      return;
    }

    // Fabric may disable Android layout animations, so the affected card has its own opacity transition.
    const opacity = Platform.OS === 'android' ? getRowOpacity(next.change.id) : undefined;
    if (!opacity) {
      LayoutAnimation.configureNext(exclusionTransition);
      setBuild(next);
      return;
    }

    const fade = NativeAnimated.timing(opacity, {
      toValue: 0, duration: exclusionFadeOutDuration, useNativeDriver: true, isInteraction: false,
    });
    fade.start(({ finished }) => {
      if (!finished) return;
      LayoutAnimation.configureNext(exclusionTransition);
      setBuild({ ...next, fadeChangedRow: true });
    });
    return () => {
      fade.stop();
      opacity.setValue(1);
    };
  });

  useEffect(() => {
    // Give the native screen a frame to display its loading state and respond to Back.
    let cancelTransition: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
      try {
        if (__DEV__ && process.env.EXPO_PUBLIC_TEST_REBUILD === '1' && attempt === 0) {
          throw new Error('Simulated first build failure');
        }
        const result = getTimeline(excludedIds);
        cancelTransition = publishBuild({ status: 'ready', result, baseline: getTimeline([]), excluded: new Set(excludedIds), change,
          changes: change ? describeChanges(getTimeline(change.previousIds), result, records) : [] });
      } catch {
        setBuild({ status: 'error' });
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelTransition?.();
    };
  }, [records, excludedIds, change, getTimeline, attempt]);

  function gapAfter(recordId: string) {
    const gap = gapsAfter.get(recordId);
    return gap ? (
      <View>
        <TimelineEntranceRow id={gap.id} register={registerRow}>
          <TransitionItem gap={gap} sample={isSample} />
        </TimelineEntranceRow>
      </View>
    ) : null;
  }

  function openSource(recordId: string) {
    router.push({ pathname: '/item-details', params: { recordId, fromTimeline: 'true' } });
  }

  function renderRow(record: SourceRecord, association?: string, alignedTime?: number) {
    const time = record.kind === 'calendar'
      ? isSample && !record.allDay
        ? recordedClock(record.start) + '–' + recordedClock(record.end)
        : calendarTimeLabel(record)
      : !isSample && alignedTime !== undefined
        ? localClock(new Date(alignedTime))
        : recordedClock(record.capturedAt);
    const excluded = build.status === 'ready' && build.excluded.has(record.id);
    const changed = completedChange?.id === record.id;
    const highlight = changed ? reduceMotion ? 'static' : excluded ? 'exclude' : 'restore' : undefined;
    return (
      <View key={record.id} style={styles.timelineSection}>
        <TimelineEntranceRow key={excluded ? 'excluded' : 'active'} id={record.id} register={registerRow}
          fadeIn={changed && build.status === 'ready' && build.fadeChangedRow && !reduceMotion}>
          <TimelineRow
            excluded={excluded}
            highlight={highlight}
            record={record}
            time={time}
            association={association}
            flags={result?.flags.get(record.id)}
            reason={excluded ? 'Available to inspect and restore.' : (confidenceByRecord?.get(record.id) ?? explainRecord(record)).reason}
            onPress={() => openSource(record.id)}
          />
        </TimelineEntranceRow>
        {build.status === 'ready' && changed && (
          <ReconstructionChange key={excluded ? 'excluded' : 'restored'} record={record} excluded={excluded}
            excludedCount={excludedCounts[record.kind]} changes={build.changes} records={records}
            onRestore={() => {
              void light();
              dispatch({ type: 'setExcluded', id: record.id, excluded: false });
            }} />
        )}
      </View>
    );
  }

  const title = isSample ? (example === 'conflicts' ? 'Conflict examples' : example === 'timing' ? '100-photo example' : sampleDay.title) : formatDay(state.day);
  const empty = records.length === 0;
  const tabBarBadge = empty ? undefined : result?.flags.size || undefined;
  const photoCount = result ? result.events.reduce((count, event) => count + event.photos.length, 0)
    + result.unassigned.length + result.uncertain.filter(({ record }) => record.kind === 'photo').length : 0;
  const guessCount = result ? [...result.gaps.values()].filter((gap) => gap.label === 'Inferred').length : 0;
  const tabOptions = useMemo(() => ({ tabBarBadge }), [tabBarBadge]);
  const excludedCounts = { photo: 0, calendar: 0 };
  const archived = new Map<string, SourceRecord>();
  const archivedByEvent = new Map<string, Timeline['events'][number]['photos']>();
  if (build.status === 'ready' && build.excluded.size) {
    for (const record of records) {
      if (build.excluded.has(record.id)) archived.set(record.id, record);
    }
    for (const record of archived.values()) excludedCounts[record.kind] += 1;
    const activeEvents = new Set(build.result.events.map(({ event }) => event.id));
    for (const { event, photos } of build.baseline.events) {
      if (!activeEvents.has(event.id)) continue;
      const hidden = photos.filter(({ photo }) => archived.has(photo.record.id));
      for (const { photo } of hidden) archived.delete(photo.record.id);
      if (hidden.length) archivedByEvent.set(event.id, hidden);
    }
  }
  const noCalendar = result && result.events.length === 0 && result.allDay.length === 0;

  return (
    <View ref={viewport} collapsable={false} style={floatingStyles.screen}>
      <Screen tab preservePosition fillHeight={building || empty} contentStyle={!building && floatingStyles.scrollClearance}>
        <Tabs.Screen options={tabOptions} />
        <Text accessibilityRole="header" style={styles.heading}>Timeline</Text>
        {isSample && <Badge>Sample data</Badge>}
        {!building && (
          <Animated.View entering={animateEntrance && result ? readyFade : undefined} style={{ gap: space.lg }}>
            <ScreenBanner title={title}>
              {!empty && build.status === 'ready' && (
                <TimelineSummary photos={photoCount} guesses={guessCount} conflicts={tabBarBadge ?? 0} />
              )}
            </ScreenBanner>
            {!empty && <TimelineGuide expanded={guideExpanded} onToggle={() => setGuideExpanded((open) => !open)} />}
          </Animated.View>
        )}
        {empty ? (
          <View style={floatingStyles.emptyState}>
            <Text accessibilityRole="header" style={[styles.heading, styles.centerText]}>No timeline yet</Text>
            <Text style={[styles.secondary, styles.centerText]}>Add photos and calendar entries to piece together a day.</Text>
            <View style={floatingStyles.emptyActions}>
              <Button mode="contained" contentStyle={styles.buttonContent} onPress={() => {
                beginTimelinePresentation();
                dispatch({ type: 'start', mode: 'sample', ...loadSampleDay() });
              }}>Try an example day</Button>
              <Button mode="outlined" contentStyle={styles.buttonContent} onPress={() => {
                beginTimelinePresentation();
                router.push('/new-reconstruction');
              }}>Build a timeline</Button>
            </View>
          </View>
        ) : building ? (
          <TimelineBuilding reduceMotion={reduceMotion} />
        ) : build.status === 'error' ? (
          <>
            <Banner>Could not build your timeline. Your selections are still available.</Banner>
            <Button onPress={() => {
              setBuild({ status: 'building' });
              setAttempt((count) => count + 1);
            }}>Try again</Button>
          </>
        ) : result && (
          <>
            {example === 'timing' && process.env.EXPO_PUBLIC_VERIFY_MVP === '1' && (
              <View onLayout={() => { const ms = performance.now() - Number(started); setLayoutMs((first) => first ?? ms); }}>
                <Text style={styles.secondary}>100 prepared photos · 10 calendar entries</Text>
                <Text style={styles.secondary}>Timeline to first layout: {layoutMs?.toFixed(1) ?? '…'} ms</Text>
                <Text style={styles.secondary}>Inference: {result.inferenceMs.toFixed(2)} ms</Text>
                <Text style={styles.secondary}>Bundled model load: {modelLoadMs.toFixed(2)} ms</Text>
              </View>
            )}
            {result.duplicateCount > 0 && (
              <Text style={styles.secondary}>
                {result.duplicateCount === 1 ? '1 repeated record counted once.' : `${result.duplicateCount} repeat selections omitted.`}
              </Text>
            )}
            {!isSample && (noCalendar || !records.some((record) => record.kind === 'photo')) && (
              <View>
                <Banner>{noCalendar ? 'Only photos are available for this timeline.' : 'Only calendar entries are available for this timeline.'}</Banner>
                <Button onPress={() => router.dismissTo('/new-reconstruction')}>Back to sources</Button>
              </View>
            )}
            {result.events.map(({ event, photos }) => (
              <View key={event.id} style={styles.timelineSection}>
                {renderRow(event)}
                {gapAfter(event.id)}
                {[...photos, ...(archivedByEvent.get(event.id) ?? [])]
                  .sort((a, b) => (a.photo.time.milliseconds ?? Infinity) - (b.photo.time.milliseconds ?? Infinity))
                  .map(({ photo, match }) => (
                    <Fragment key={photo.record.id}>
                      {renderRow(photo.record, build.status === 'ready' && build.excluded.has(photo.record.id) ? undefined
                        : photoNote(photo, match === 'place' ? 'Place match' : 'Tentative match'), photo.time.milliseconds)}
                      {gapAfter(photo.record.id)}
                    </Fragment>
                  ))}
              </View>
            ))}
            {archived.size > 0 && (
              <View style={styles.timelineSection}>
                <Text accessibilityRole="header" style={styles.heading}>Excluded sources</Text>
                {[...archived.values()].map((record) => renderRow(record))}
              </View>
            )}
            {result.allDay.length > 0 && (
              <View style={styles.timelineSection}>
                <Text accessibilityRole="header" style={styles.heading}>All-day plans</Text>
                {result.allDay.map((event) => renderRow(event))}
              </View>
            )}
            {result.unassigned.length > 0 && (
              <View style={styles.timelineSection}>
                <Text accessibilityRole="header" style={styles.heading}>Unassigned</Text>
                {result.unassigned.map((photo) => renderRow(photo.record, photoNote(photo), photo.time.milliseconds))}
              </View>
            )}
            {result.uncertain.length > 0 && (
              <View style={styles.timelineSection}>
                <Text accessibilityRole="header" style={styles.heading}>Uncertain</Text>
                {result.uncertain.map(({ record, photo, candidates }) => renderRow(
                  record,
                  photoNote(photo, candidates.length > 0
                    ? 'Could fit ' + candidates.map((event) => event.title).join(' or ')
                    : 'Time unavailable'),
                  photo?.time.milliseconds,
                ))}
              </View>
            )}
          </>
        )}
      </Screen>
      {!building && (
        <PressableScale accessibilityRole="button" accessibilityLabel="New timeline"
          onPress={() => {
            if (!isSample) {
              startNewReconstruction();
              return;
            }
            startDraft();
            router.push({ pathname: '/new-reconstruction', params: { draft: '1' } });
          }}
          containerStyle={[floatingStyles.position, {
            bottom: insets.bottom + tabBarHeight + actionGap,
            right: insets.right + actionGap,
          }]}
          style={({ pressed }) => [floatingStyles.button, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
          <Plus size={26} color={colors.onAccent} accessible={false} />
        </PressableScale>
      )}
    </View>
  );
}

const floatingStyles = StyleSheet.create({
  screen: { flex: 1 },
  emptyState: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: space.sm },
  emptyActions: { width: '100%', maxWidth: 320, marginTop: space.sm, gap: space.sm },
  scrollClearance: { paddingBottom: tabBarHeight + actionGap + actionSize + space.sm },
  position: { position: 'absolute' },
  button: {
    width: actionSize, height: actionSize, borderRadius: actionSize / 2,
    alignItems: 'center', justifyContent: 'center',
  },
});

type TimelineViewRef = ComponentRef<typeof View>;
type EntranceRow = { view: TimelineViewRef; progress: NativeAnimated.Value; opacity: NativeAnimated.Value };
type RegisterRow = (
  id: string, view: TimelineViewRef | null, progress: NativeAnimated.Value, opacity: NativeAnimated.Value,
) => void;

function useTimelineRowEntrance(
  focused: boolean, ready: boolean, change: SourceChange | undefined, reduceMotion: boolean,
  topInset: number, bottomInset: number,
) {
  const viewport = useRef<TimelineViewRef>(null);
  const rows = useRef(new Map<string, EntranceRow>());
  const playedForFocus = useRef(false);
  const lastFocusedChange = useRef(change);

  const registerRow = useCallback<RegisterRow>((id, view, progress, opacity) => {
    if (view) rows.current.set(id, { view, progress, opacity });
    else rows.current.delete(id);
  }, []);

  useLayoutEffect(() => {
    if (!focused) {
      playedForFocus.current = false;
      return;
    }

    // Returning from Item Details after Exclude or Restore uses the existing layout transition.
    if (change !== lastFocusedChange.current) {
      lastFocusedChange.current = change;
      playedForFocus.current = true;
    }
    if (!ready || playedForFocus.current) return;
    playedForFocus.current = true;
    if (reduceMotion) return;

    let cancelled = false;
    let selected: EntranceRow[] = [];
    let animation: NativeAnimated.CompositeAnimation | undefined;

    const screen = viewport.current;
    if (!screen) return;
    const measurements = [...rows.current.values()].map(async (row) => ({
      row, ...await measureVerticalBounds(row.view),
    }));
    void Promise.all([
      AccessibilityInfo.isReduceMotionEnabled(),
      measureVerticalBounds(screen),
      Promise.all(measurements),
    ]).then(([enabled, bounds, measured]) => {
      if (cancelled || enabled) return;
      const top = bounds.top + topInset;
      const bottom = bounds.bottom - bottomInset - tabBarHeight;

      selected = measured
        .filter((row) => row.bottom > top && row.top < bottom && row.bottom > row.top)
        .sort((a, b) => a.top - b.top)
        .slice(0, entranceRowLimit)
        .map(({ row }) => row);
      if (!selected.length) return;

      for (const { progress } of selected) progress.setValue(0);
      animation = NativeAnimated.parallel(selected.map(({ progress }, index) =>
        NativeAnimated.timing(progress, { toValue: 1, duration: 250, delay: index * 40, useNativeDriver: true, isInteraction: false }),
      ));
      animation.start();
    }).catch(() => {});

    return () => {
      cancelled = true;
      animation?.stop();
      for (const { progress } of selected) progress.setValue(1);
    };
  }, [focused, ready, change, reduceMotion, topInset, bottomInset]);

  const getRowOpacity = useCallback((id: string) => rows.current.get(id)?.opacity, []);
  return { viewport, registerRow, getRowOpacity };
}

function measureVerticalBounds(view: TimelineViewRef) {
  return new Promise<{ top: number; bottom: number }>((resolve) => {
    view.measureInWindow((_x, y, _width, height) => resolve({ top: y, bottom: y + height }));
  });
}

function TimelineEntranceRow({ id, register, children, fadeIn = false }: {
  id: string; register: RegisterRow; children: ReactNode; fadeIn?: boolean;
}) {
  const [progress] = useState(() => new NativeAnimated.Value(1));
  const [opacity] = useState(() => new NativeAnimated.Value(fadeIn ? 0 : 1));
  const style = useMemo(() => ({
    opacity: NativeAnimated.multiply(progress, opacity),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  }), [progress, opacity]);
  const attach = useCallback(
    (view: TimelineViewRef | null) => register(id, view, progress, opacity), [id, register, progress, opacity],
  );

  useLayoutEffect(() => {
    if (!fadeIn) return;
    const fade = NativeAnimated.timing(opacity, {
      toValue: 1, duration: exclusionDuration - exclusionFadeOutDuration, useNativeDriver: true, isInteraction: false,
    });
    fade.start();
    return () => {
      fade.stop();
      opacity.setValue(1);
    };
  }, [fadeIn, opacity]);

  return <NativeAnimated.View ref={attach} collapsable={false} style={style}>{children}</NativeAnimated.View>;
}

function photoNote(
  photo: ReturnType<typeof groupRecords>['unassigned'][number] | undefined,
  match?: string,
) {
  const notes = [];
  if (match) notes.push(match);
  if (photo?.time.status === 'assumed') notes.push('Assumed time zone');
  if (photo?.time.status === 'corrected') notes.push('Selected time zone');
  if (photo?.possibleDuplicateOf) notes.push('Possible duplicate');
  return notes.map(plainReason).join(' · ');
}
