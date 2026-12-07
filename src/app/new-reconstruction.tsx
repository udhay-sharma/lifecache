import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, Camera, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { useAppMotion } from '@/app-motion';
import { useAppTheme } from '@/theme-context';

import { PressableScale, ScaleOnPress } from '@/components/pressable-scale';
import { displayLabel, displayTitle, photoTimeTitle, plainReason } from '@/components/display-text';
import { DayPicker } from '@/components/day-picker';
import { GroupingPreview } from '@/components/grouping-preview';
import { Badge, Banner, Screen, useStyles } from '@/components/lifecache-ui';
import { LibraryPhotoPicker } from '@/components/library-photo-picker';
import { PhotoSourceComparison } from '@/components/photo-source-comparison';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { readCalendar } from '@/reconstruction/calendar-source';
import { pickPhotos } from '@/reconstruction/photo-source';
import type { CalendarRecord, PhotoRecord } from '@/reconstruction/records';
import { useSession } from '@/reconstruction/session';
import { space } from '@/theme';

type CalendarStatus = 'idle' | 'loading' | 'ready' | 'denied' | 'settings' | 'error' | 'unavailable';

function calendarDescription(status: CalendarStatus, count: number) {
  switch (status) {
    case 'idle': return 'Tap to read entries for this day.';
    case 'loading': return 'Reading calendar entries…';
    case 'ready':
      if (count === 0) return 'No entries found for this day. Tap to check again.';
      return count === 1 ? '1 entry found · Tap to refresh' : count + ' entries found · Tap to refresh';
    case 'denied': return 'Calendar access denied. Tap to retry.';
    case 'settings': return 'Allow Calendar in app settings, then tap here to retry.';
    case 'error': return 'Could not read your calendar. Tap to retry.';
    case 'unavailable': return 'Calendar access is available on Android.';
  }
}

export default function NewReconstructionScreen() {
  const { colors } = useAppTheme();
  const sourceStyles = useSourceStyles();
  const styles = useStyles();
  const { draft } = useLocalSearchParams<{ draft?: string }>();
  const editingDraft = draft === '1';
  const { state, dispatch, publishDraft } = useSession(editingDraft);
  const { beginTimelinePresentation } = useAppMotion();
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [calendarStatus, setCalendarStatus] = useState<CalendarStatus>('idle');
  const request = useRef(0);
  const reading = useRef(false);
  const photoRequest = useRef(0);
  const picking = useRef(false);
  const [isPicking, setIsPicking] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const calendarRecords = state.records.filter((record): record is CalendarRecord => record.kind === 'calendar');
  const photoRecords = state.records.filter((record): record is PhotoRecord => record.kind === 'photo');

  useEffect(() => () => {
    request.current += 1;
    photoRequest.current += 1;
  }, []);

  function openSource(recordId: string) {
    router.push({ pathname: '/item-details', params: { recordId, draft } });
  }

  function selectDay(day: Date) {
    if (day.toDateString() === state.day.toDateString()) return;

    request.current += 1;
    reading.current = false;
    dispatch({ type: 'selectDay', day });
    setCalendarStatus('idle');
    setMessage('');
  }

  async function importCalendar() {
    if (reading.current) return;

    const requestId = ++request.current;
    const day = state.day;
    reading.current = true;
    setCalendarStatus('loading');
    setMessage('');

    try {
      const result = await readCalendar(day);
      if (requestId !== request.current) return;

      if (result.status === 'ready') {
        dispatch({ type: 'replaceSource', kind: 'calendar', records: result.records });
      }

      setCalendarStatus(result.status === 'denied' && !result.canAskAgain ? 'settings' : result.status);
    } catch {
      if (requestId === request.current) setCalendarStatus('error');
    } finally {
      if (requestId === request.current) reading.current = false;
    }
  }

  async function importPhotos() {
    if (Platform.OS === 'android') {
      setMessage('');
      setShowLibrary(true);
      return;
    }
    if (picking.current) return;

    const requestId = ++photoRequest.current;
    picking.current = true;
    setIsPicking(true);
    setPhotoError(false);
    setMessage('');

    try {
      const records = await pickPhotos();
      if (records && requestId === photoRequest.current) {
        dispatch({ type: 'replaceSource', kind: 'photo', records });
      }
    } catch {
      if (requestId === photoRequest.current) setPhotoError(true);
    } finally {
      if (requestId === photoRequest.current) {
        picking.current = false;
        setIsPicking(false);
      }
    }
  }

  const photoPreviews = photoRecords.filter((record) => record.image).slice(0, 4);

  return (
    <Screen>
      <Text accessibilityRole="header" style={[styles.hero, sourceStyles.headline]}>
        {displayLabel('Pick a day,')}{'\n'}<Text style={sourceStyles.accent}>{displayLabel('add sources.')}</Text>
      </Text>
      <View style={styles.timelineSection}>
        <Text style={styles.secondary}>{displayLabel('Day')}</Text>
        <DayPicker value={state.day} onChange={selectDay} />
      </View>
      <View style={styles.timelineSection}>
        <Text style={styles.secondary}>{displayLabel('Sources')}</Text>
        <View accessibilityLiveRegion="polite" style={styles.card}>
          <SourceHeader
            title={displayLabel('Calendar')}
            description={plainReason(calendarDescription(calendarStatus, calendarRecords.length))}
            icon={CalendarDays}
            onPress={calendarStatus === 'loading' ? undefined : importCalendar}
            trailing={calendarStatus === 'ready'
              ? <Badge tone="evidence">{displayLabel('Allowed')}</Badge>
              : calendarStatus === 'loading'
                ? <ActivityIndicator accessibilityLabel="Reading calendar entries" />
                : undefined}
          />
          {calendarStatus === 'settings' && (
            <Button contentStyle={styles.buttonContent}
              onPress={() => {
                void Linking.openSettings().catch(() => setMessage('Open LifeCache permissions in Android Settings.'));
              }}>
              {displayLabel('Open Settings')}
            </Button>
          )}
          {calendarRecords.length > 0 && ['denied', 'settings', 'error'].includes(calendarStatus) && (
            <Banner>{plainReason('Showing the entries from your last successful import.')}</Banner>
          )}
          {calendarRecords.length > 0 && (
            <View>
              {calendarRecords.map((record) => (
                <Pressable
                  key={record.id}
                  accessibilityRole="button"
                  accessibilityLabel={'Open ' + displayTitle(record)}
                  onPress={() => openSource(record.id)}
                  style={({ pressed }) => [sourceStyles.entry, styles.cardTop, styles.buttonContent, pressed && styles.pressed]}>
                  <View style={styles.fill}>
                    <Text style={styles.cardTitle}>{displayTitle(record)}</Text>
                    <Text style={styles.secondary}>{calendarTimeLabel(record)}</Text>
                    {record.venue && <Text style={styles.secondary}>{record.venue}</Text>}
                  </View>
                  <ChevronRight size={20} color={colors.secondary} accessible={false} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
        <View accessibilityLiveRegion="polite" style={styles.card}>
          <SourceHeader
            title={displayLabel('Photos')}
            description={plainReason(isPicking ? 'Choosing photos…' : photoRecords.length > 0
              ? photoRecords.length + ' selected · Tap to change'
              : 'No photos selected · Tap to choose')}
            icon={Camera}
            onPress={isPicking ? undefined : importPhotos}
          />
          {photoPreviews.length > 0 && (
            <View style={sourceStyles.previews} accessible={false} accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              {photoPreviews.map((record) => (
                <Image key={record.id} source={record.image} style={sourceStyles.preview} contentFit="cover" />
              ))}
            </View>
          )}
          {photoError && <Banner>{plainReason('Could not open your photos. Tap Photos to try again.')}</Banner>}
          {photoRecords.length > 0 && (
            <View>
              {photoRecords.map((record) => {
                const title = photoTimeTitle(record);
                return (
                  <Pressable
                    key={record.id}
                    accessibilityRole="button"
                    accessibilityLabel={'Open ' + title}
                    onPress={() => openSource(record.id)}
                    style={({ pressed }) => [sourceStyles.entry, styles.cardTop, styles.buttonContent, pressed && styles.pressed]}>
                    {record.image && (
                      <Image source={record.image} style={styles.thumbnail} accessibilityLabel={title} />
                    )}
                    <View style={styles.fill}>
                      <Text style={styles.cardTitle}>{title}</Text>
                      <Text style={styles.secondary}>{displayLabel(record.coordinates ? 'Location found' : 'No location')}</Text>
                      <Text style={styles.secondary}>
                        {record.sourceOffset ? 'Recorded time zone: UTC' + record.sourceOffset : plainReason('Time zone offset unavailable')}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={colors.secondary} accessible={false} />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>
      {showLibrary && (
        <LibraryPhotoPicker
          day={state.day}
          selected={photoRecords}
          onCancel={() => setShowLibrary(false)}
          onConfirm={(records, elapsedMs) => {
            if (elapsedMs !== undefined && process.env.EXPO_PUBLIC_VERIFY_MVP === '1') {
              setMessage('Photo selection read: ' + elapsedMs.toFixed(1) + ' ms');
            }
            dispatch({ type: 'replaceSource', kind: 'photo', records });
            setShowLibrary(false);
          }}
        />
      )}
      {__DEV__ && process.env.EXPO_PUBLIC_SOURCE_DIAGNOSTICS === '1' && Platform.OS === 'android' && (
        <PhotoSourceComparison key={state.day.getTime()} day={state.day} />
      )}
      {__DEV__ && process.env.EXPO_PUBLIC_SOURCE_DIAGNOSTICS === '1' && <GroupingPreview records={state.records} places={state.places} />}
      {message ? <Banner>{plainReason(message)}</Banner> : null}
      <View style={styles.timelineSection}>
        <ScaleOnPress>
          {(pressEvents) => (
            <Button
              {...pressEvents}
              mode="contained"
              buttonColor={colors.accent}
              textColor={colors.onAccent}
              style={sourceStyles.buildButton}
              contentStyle={sourceStyles.buildButtonContent}
              disabled={calendarStatus === 'loading' || isPicking}
              onPress={() => {
                if (state.records.length === 0) {
                  setMessage('Add a calendar entry or photo to build your timeline.');
                  return;
                }
                setMessage('');
                if (editingDraft) {
                  beginTimelinePresentation();
                  publishDraft();
                }
                router.navigate('/timeline');
              }}>
              {displayLabel('Build timeline')}
            </Button>
          )}
        </ScaleOnPress>
        <Text style={[styles.secondary, sourceStyles.caption]}>{plainReason('Processed on this device')}</Text>
      </View>
    </Screen>
  );
}

function SourceHeader({ title, description, icon: Icon, onPress, trailing }: {
  title: string;
  description: string;
  icon: LucideIcon;
  onPress?: () => void;
  trailing?: ReactNode;
}) {
  const styles = useStyles();
  const sourceStyles = useSourceStyles();
  const { colors } = useAppTheme();
  const content = (
    <>
      <View style={sourceStyles.iconTile}>
        <Icon size={20} color={colors.accent} accessible={false} />
      </View>
      <View style={styles.fill}>
        <View style={sourceStyles.sourceTitle}>
          <Text style={styles.cardTitle}>{title}</Text>
          {trailing}
        </View>
        <Text style={styles.secondary}>{description}</Text>
      </View>
      {onPress && <ChevronRight size={20} color={colors.secondary} accessible={false} />}
    </>
  );

  if (!onPress) return <View style={[styles.cardTop, styles.buttonContent]}>{content}</View>;
  return (
    <PressableScale accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.cardTop, styles.buttonContent, pressed && styles.pressed]}>
      {content}
    </PressableScale>
  );
}

const staticStyles = StyleSheet.create({
  headline: { fontWeight: '600' },
  sourceTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  previews: { flexDirection: 'row', gap: space.sm },
  preview: { width: 48, height: 48, borderRadius: space.sm, flexShrink: 1 },
  buildButton: { borderRadius: 999 },
  buildButtonContent: { minHeight: 52 },
  caption: { textAlign: 'center' },
});

function useSourceStyles() {
  const { colors } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      accent: { color: colors.accent },
      iconTile: {
        width: 38, height: 38, borderRadius: space.md, backgroundColor: colors.accentSoft,
        alignItems: 'center', justifyContent: 'center',
      },
      entry: {
        paddingVertical: space.sm, borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth,
      },
    }),
  }), [colors]);
}
