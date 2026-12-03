import { useRouter } from 'expo-router';
import { Text } from 'react-native';

import { Badge, Screen, TimelineRow, styles } from '@/components/lifecache-ui';
import { formatDay, recordedClock } from '@/reconstruction/dates';
import type { SourceRecord } from '@/reconstruction/records';
import { sampleDay } from '@/reconstruction/sample';
import { useSession } from '@/reconstruction/session';

const sourceTime = (record: SourceRecord) => record.kind === 'calendar' ? record.start : record.capturedAt;

function sortableTime(record: SourceRecord) {
  const time = Date.parse(sourceTime(record) ?? '');
  return Number.isNaN(time) ? Infinity : time;
}

export default function TimelineScreen() {
  const router = useRouter();
  const { state } = useSession();
  const isSample = state.mode === 'sample';
  const records = [...new Map(state.records.map((record) => [record.id, record])).values()];
  records.sort((a, b) => sortableTime(a) - sortableTime(b));

  return (
    <Screen>
      {isSample && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>
        {isSample ? sampleDay.title : formatDay(state.day)}
      </Text>
      <Text style={styles.secondary}>
        {records.length > 0 ? 'Source records' : 'There are no source records to show yet.'}
      </Text>
      {records.map((record) => (
        <TimelineRow
          key={record.id}
          record={record}
          time={recordedClock(sourceTime(record))}
          onPress={() => router.push({ pathname: '/item-details', params: { recordId: record.id } })}
        />
      ))}
    </Screen>
  );
}
