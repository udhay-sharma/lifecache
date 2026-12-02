import { useRouter } from 'expo-router';
import { Text } from 'react-native';

import { Badge, Screen, TimelineRow, styles } from '@/components/lifecache-ui';
import { formatDay, recordedClock } from '@/reconstruction/dates';
import { useSession } from '@/reconstruction/session';

export default function TimelineScreen() {
  const router = useRouter();
  const { state } = useSession();
  const isSample = state.mode === 'sample';

  return (
    <Screen>
      {isSample && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>
        {isSample ? 'Saturday photo walk' : formatDay(state.day)}
      </Text>
      <Text style={styles.secondary}>
        {state.records.length > 0 ? 'Source records' : 'There are no source records to show yet.'}
      </Text>
      {state.records.map((record) => (
        <TimelineRow
          key={record.id}
          record={record}
          time={recordedClock(record.kind === 'calendar' ? record.start : record.capturedAt)}
          onPress={() => router.push({ pathname: '/item-details', params: { recordId: record.id } })}
        />
      ))}
    </Screen>
  );
}
