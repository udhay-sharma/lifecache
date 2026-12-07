import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { CalendarDays, Camera, ChevronRight } from 'lucide-react-native';
import { useMemo, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { useAppTheme } from '@/theme-context';

import { DayPicker } from '@/components/day-picker';
import { GroupingPreview } from '@/components/grouping-preview';
import { Banner, Screen, SourceCard, useStyles } from '@/components/lifecache-ui';
import { LibraryPhotoPicker } from '@/components/library-photo-picker';
import { PhotoSourceComparison } from '@/components/photo-source-comparison';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { readCalendar } from '@/reconstruction/calendar-source';
import { resolvePhotoPlace } from '@/reconstruction/places';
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
  const calendarStyles = useCalendarStyles();
  const styles = useStyles();
  const { state, dispatch } = useSession();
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
    router.push({ pathname: '/item-details', params: { recordId } });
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

  return (
    <Screen>
      <Text style={styles.secondary}>Day</Text>
      <DayPicker value={state.day} onChange={selectDay} />
      <Text style={styles.secondary}>Sources</Text>
      <View accessibilityLiveRegion="polite" style={calendarStyles.group}>
        <SourceCard
          title="Calendar"
          description={calendarDescription(calendarStatus, calendarRecords.length)}
          icon={CalendarDays}
          onPress={calendarStatus === 'loading' ? undefined : importCalendar}>
          {calendarStatus === 'loading' && <ActivityIndicator accessibilityLabel="Reading calendar entries" />}
        </SourceCard>
        {calendarStatus === 'settings' && (
          <Button
            onPress={() => {
              void Linking.openSettings().catch(() => setMessage('Open LifeCache permissions in Android Settings.'));
            }}>
            Open Settings
          </Button>
        )}
        {calendarRecords.length > 0 && ['denied', 'settings', 'error'].includes(calendarStatus) && (
          <Banner>Showing the entries from your last successful import.</Banner>
        )}
        {calendarRecords.length > 0 && (
          <View style={styles.card}>
            {calendarRecords.map((record) => (
              <Pressable
                key={record.id}
                accessibilityRole="button"
                accessibilityLabel={'Open ' + record.title}
                onPress={() => openSource(record.id)}
                style={[calendarStyles.entry, styles.cardTop]}>
                <View style={styles.fill}>
                  <Text style={styles.cardTitle}>{record.title}</Text>
                  <Text style={styles.secondary}>{calendarTimeLabel(record)}</Text>
                  {record.venue && <Text style={styles.secondary}>{record.venue}</Text>}
                </View>
                <ChevronRight size={20} color={colors.secondary} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
      <View accessibilityLiveRegion="polite" style={calendarStyles.group}>
        <SourceCard
          title="Photos"
          description={isPicking ? 'Choosing photos…' : photoRecords.length > 0
            ? photoRecords.length + ' selected · Tap to change'
            : 'No photos selected · Tap to choose'}
          icon={Camera}
          onPress={isPicking ? undefined : importPhotos}
        />
        {photoError && <Banner>Could not open your photos. Tap Photos to try again.</Banner>}
        {photoRecords.length > 0 && (
          <View style={styles.card}>
            {photoRecords.map((record) => {
              const place = resolvePhotoPlace(record, state.places);
              return (
                <Pressable
                  key={record.id}
                  accessibilityRole="button"
                  accessibilityLabel={'Open ' + record.title}
                  onPress={() => openSource(record.id)}
                  style={[calendarStyles.entry, styles.cardTop]}>
                  {record.image && (
                    <Image source={record.image} style={styles.thumbnail} accessibilityLabel={record.title} />
                  )}
                  <View style={styles.fill}>
                    <Text style={styles.cardTitle}>{record.title}</Text>
                    <Text style={styles.secondary}>
                      {record.capturedAt ? 'Captured ' + record.capturedAt.slice(0, 10) + ' · ' + record.capturedAt.slice(11, 16) : 'Capture time unavailable'}
                    </Text>
                    <Text style={styles.secondary}>
                      {record.sourceOffset ? 'Time zone offset ' + record.sourceOffset : 'Time zone offset unavailable'}
                    </Text>
                    <Text style={styles.secondary}>
                      {place?.name ?? (record.coordinates
                        ? 'GPS ' + record.coordinates.latitude.toFixed(5) + ', ' + record.coordinates.longitude.toFixed(5)
                        : 'GPS unavailable')}
                    </Text>
                  </View>
                  <ChevronRight size={20} color={colors.secondary} />
                </Pressable>
              );
            })}
          </View>
        )}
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
      {message ? <Banner>{message}</Banner> : null}
      <Button
        mode="contained"
        style={styles.button}
        contentStyle={styles.buttonContent}
        disabled={calendarStatus === 'loading' || isPicking}
        onPress={() => {
          if (state.records.length === 0) {
            setMessage('Add a calendar entry or photo to build your timeline.');
            return;
          }
          setMessage('');
          router.navigate('/timeline');
        }}>
        Build timeline
      </Button>
    </Screen>
  );
}

const staticStyles = StyleSheet.create({
  group: { gap: space.sm },
});

function useCalendarStyles() {
  const { colors } = useAppTheme();
  return useMemo(() => ({
    ...staticStyles,
    ...StyleSheet.create({
      entry: {
        gap: space.xs,
        paddingBottom: space.sm,
        borderBottomColor: colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
    }),
  }), [colors]);
}
