import { Tabs, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, BackHandler, Platform, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import Animated, { LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { light } from '@/haptics';
import { plainReason } from '@/components/display-text';
import { TimelineGuide, TimelineSummary } from '@/components/timeline-intro';
import { TransitionItem } from '@/components/transition-item';
import { ReconstructionChange } from '@/components/reconstruction-change';
import { Badge, Banner, Screen, TimelineRow, useStyles } from '@/components/lifecache-ui';
import { calendarTimeLabel, localClock } from '@/reconstruction/calendar-records';
import { explainGrouping, explainRecord } from '@/reconstruction/confidence';
import { formatDay, recordedClock } from '@/reconstruction/dates';
import { describeChanges, type SourceChange, type Timeline } from '@/reconstruction/exclusions';
import type { groupRecords } from '@/reconstruction/grouping';
import type { SourceRecord } from '@/reconstruction/records';
import { modelLoadMs } from '@/reconstruction/transition-model';
import { sampleDay } from '@/reconstruction/sample';
import { useSession } from '@/reconstruction/session';

let hasOpenedTimeline = false;
const rowTransition = LinearTransition.duration(250).reduceMotion(ReduceMotion.Never);

type BuildState =
  | { status: 'building' | 'error' }
  | { status: 'ready'; result: Timeline; baseline: Timeline; excluded: ReadonlySet<string>;
      change?: SourceChange; changes: string[] };

export default function TimelineScreen() {
  const { example, started } = useLocalSearchParams<{ example?: string; started?: string }>();
  const { state: { resetVersion } } = useSession();
  return <TimelineContent key={resetVersion + ':' + (started ?? example ?? 'day')} example={example} started={started} />;
}

function TimelineContent({ example, started }: { example?: string; started?: string }) {
  const styles = useStyles();
  const router = useRouter();
  const [layoutMs, setLayoutMs] = useState<number>();
  const { state, dispatch, getTimeline } = useSession();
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

  useEffect(() => {
    // Give the native screen a frame to display its loading state and respond to Back.
    const frame = requestAnimationFrame(() => {
      try {
        if (__DEV__ && process.env.EXPO_PUBLIC_TEST_REBUILD === '1' && attempt === 0) {
          throw new Error('Simulated first build failure');
        }
        const result = getTimeline(excludedIds);
        setBuild({ status: 'ready', result, baseline: getTimeline([]), excluded: new Set(excludedIds), change,
          changes: change ? describeChanges(getTimeline(change.previousIds), result, records) : [] });
      } catch {
        setBuild({ status: 'error' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [records, excludedIds, change, getTimeline, attempt]);

  const initialReduceMotion = useReducedMotion();
  const [reduceMotion, setReduceMotion] = useState(initialReduceMotion);
  useEffect(() => {
    let needsInitialPreference = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      needsInitialPreference = false;
      setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (needsInitialPreference) setReduceMotion(enabled);
    }).catch(() => {});
    return () => {
      needsInitialPreference = false;
      subscription?.remove();
    };
  }, []);

  const completedChange = build.status === 'ready' ? build.change : undefined;
  const layout = completedChange && !reduceMotion ? rowTransition : undefined;
  const result = build.status === 'ready' ? build.result : undefined;
  const confidenceByRecord = result ? explainGrouping(result) : undefined;

  const gapsAfter = new Map([...(result?.gaps.values() ?? [])].map((gap) => [gap.photos[0]?.id ?? gap.eventId, gap]));
  function gapAfter(recordId: string) {
    const gap = gapsAfter.get(recordId);
    return gap ? (
      <Animated.View layout={layout}><TransitionItem gap={gap} sample={isSample} /></Animated.View>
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
      <Animated.View key={record.id} layout={layout} style={styles.timelineSection}>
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
        {build.status === 'ready' && changed && (
          <ReconstructionChange key={excluded ? 'excluded' : 'restored'} record={record} excluded={excluded}
            excludedCount={excludedCounts[record.kind]} changes={build.changes} records={records}
            reduceMotion={reduceMotion} onRestore={() => {
              void light();
              dispatch({ type: 'setExcluded', id: record.id, excluded: false });
            }} />
        )}
      </Animated.View>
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
    <Screen tab preservePosition>
      <Tabs.Screen options={tabOptions} />
      <Text accessibilityRole="header" style={styles.heading}>Timeline</Text>
      {isSample && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>
        {build.status === 'building' && !empty ? 'Building your timeline' : title}
      </Text>
      {!empty && build.status === 'ready' && (
        <TimelineSummary photos={photoCount} guesses={guessCount} conflicts={tabBarBadge ?? 0} />
      )}
      <TimelineGuide expanded={guideExpanded} onToggle={() => setGuideExpanded((open) => !open)} />
      {empty ? (
        <>
          <Banner>Add photos or calendar entries to build a timeline.</Banner>
          <Button onPress={() => router.push('/new-reconstruction')}>Build a timeline</Button>
        </>
      ) : build.status === 'building' ? (
        <View style={styles.cardTop} accessibilityLiveRegion="polite">
          <ActivityIndicator />
          <Text style={styles.secondary}>Aligning times and grouping events…</Text>
        </View>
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
            <Animated.View key={event.id} layout={layout} style={styles.timelineSection}>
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
            </Animated.View>
          ))}
          {archived.size > 0 && (
            <Animated.View layout={layout} style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>Excluded sources</Text>
              {[...archived.values()].map((record) => renderRow(record))}
            </Animated.View>
          )}
          {result.allDay.length > 0 && (
            <Animated.View layout={layout} style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>All-day plans</Text>
              {result.allDay.map((event) => renderRow(event))}
            </Animated.View>
          )}
          {result.unassigned.length > 0 && (
            <Animated.View layout={layout} style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>Unassigned</Text>
              {result.unassigned.map((photo) => renderRow(photo.record, photoNote(photo), photo.time.milliseconds))}
            </Animated.View>
          )}
          {result.uncertain.length > 0 && (
            <Animated.View layout={layout} style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>Uncertain</Text>
              {result.uncertain.map(({ record, photo, candidates }) => renderRow(
                record,
                photoNote(photo, candidates.length > 0
                  ? 'Could fit ' + candidates.map((event) => event.title).join(' or ')
                  : 'Time unavailable'),
                photo?.time.milliseconds,
              ))}
            </Animated.View>
          )}
        </>
      )}
    </Screen>
  );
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
