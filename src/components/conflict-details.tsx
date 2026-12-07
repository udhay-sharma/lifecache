import { useRouter } from 'expo-router';
import { CalendarDays, Camera } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { displayLabel, displayTitle, plainReason } from './display-text';
import { PathChip, SourceCard, useStyles } from './lifecache-ui';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import type { Conflict } from '@/reconstruction/conflicts';
import { recordedClock } from '@/reconstruction/dates';

export function ConflictDetails({ flags, sample }: { flags: readonly Conflict[]; sample: boolean }) {
  const styles = useStyles();
  const router = useRouter();
  return (
    <View style={styles.timelineSection}>
      <Text accessibilityRole="header" style={[styles.heading, conflictStyles.heading]}>Why this is flagged</Text>
      {flags.map(({ label, reason, sources, confidence }) => (
        <View key={JSON.stringify([label, ...sources.map((source) => source.id)])} style={styles.timelineSection}>
          <PathChip tone={label === 'Possible evidence conflict' ? 'conflict' : 'warning'}>{displayLabel(label)}</PathChip>
          <Text style={styles.cardTitle}>{confidence} confidence</Text>
          <Text style={styles.secondary}>{plainReason(reason)}</Text>
          {sources.map((source) => {
            const calendar = source.kind === 'calendar';
            const time = calendar
              ? sample ? recordedClock(source.start) + '–' + recordedClock(source.end) : calendarTimeLabel(source)
              : recordedClock(source.capturedAt);
            return (
              <SourceCard key={source.id} title={displayTitle(source)} icon={calendar ? CalendarDays : Camera}
                description={displayLabel(calendar ? 'Scheduled' : 'Evidence') + ' · ' + time}
                onPress={() => router.push({ pathname: '/item-details', params: { recordId: source.id, fromTimeline: 'false' } })} />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const conflictStyles = StyleSheet.create({ heading: { fontWeight: '600' } });
