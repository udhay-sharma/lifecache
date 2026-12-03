import { CalendarDays, Camera } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';

import { DayPicker } from '@/components/day-picker';
import { Banner, Screen, SourceCard, styles } from '@/components/lifecache-ui';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { readCalendar } from '@/reconstruction/calendar-source';
import type { CalendarRecord } from '@/reconstruction/records';
import { useSession } from '@/reconstruction/session';
import { colors, space } from '@/theme';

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
  const { state, dispatch } = useSession();
  const [message, setMessage] = useState('');
  const [calendarStatus, setCalendarStatus] = useState<CalendarStatus>('idle');
  const request = useRef(0);
  const reading = useRef(false);
  const calendarRecords = state.records.filter((record): record is CalendarRecord => record.kind === 'calendar');
  const photoCount = state.records.length - calendarRecords.length;

  useEffect(() => () => { request.current += 1; }, []);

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
    dispatch({ type: 'replaceSource', kind: 'calendar', records: [] });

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
        {calendarRecords.length > 0 && (
          <View style={styles.card}>
            {calendarRecords.map((record) => (
              <View key={record.id} style={calendarStyles.entry}>
                <Text style={styles.cardTitle}>{record.title}</Text>
                <Text style={styles.secondary}>{calendarTimeLabel(record)}</Text>
                {record.venue && <Text style={styles.secondary}>{record.venue}</Text>}
              </View>
            ))}
          </View>
        )}
      </View>
      <SourceCard
        title="Photos"
        description={photoCount > 0 ? photoCount + ' selected' : 'No photos selected'}
        icon={Camera}
        onPress={() => setMessage('Photo import is not available in this build.')}
      />
      {message ? <Banner>{message}</Banner> : null}
      <Button
        mode="contained"
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={() => setMessage(state.records.length === 0
          ? 'Add a calendar entry or photo to build your timeline.'
          : 'Timeline reconstruction is not available in this build.')}>
        Build timeline
      </Button>
    </Screen>
  );
}

const calendarStyles = StyleSheet.create({
  group: { gap: space.sm },
  entry: {
    gap: space.xs,
    paddingBottom: space.sm,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
