import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, Camera } from 'lucide-react-native';
import { Text } from 'react-native';

import { Badge, Screen, SourceCard, styles } from '@/components/lifecache-ui';
import { recordedClock } from '@/reconstruction/dates';
import { useSession } from '@/reconstruction/session';

export default function ItemDetailsScreen() {
  const { recordId } = useLocalSearchParams<{ recordId: string }>();
  const { state } = useSession();
  const record = state.records.find(({ id }) => id === recordId);

  if (!record) {
    return <Screen><Text style={styles.secondary}>This source is unavailable.</Text></Screen>;
  }

  const scheduled = record.kind === 'calendar';
  const time = scheduled
    ? recordedClock(record.start) + '–' + recordedClock(record.end)
    : recordedClock(record.capturedAt);

  return (
    <Screen>
      {state.mode === 'sample' && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>{record.title}</Text>
      <Badge tone={scheduled ? 'neutral' : 'evidence'}>{scheduled ? 'Scheduled' : 'Evidence'}</Badge>
      <SourceCard
        title={scheduled ? 'Calendar entry' : 'Original photo'}
        description={time}
        icon={scheduled ? CalendarDays : Camera}>
        {scheduled && record.venue && <Text style={styles.secondary}>{record.venue}</Text>}
        {!scheduled && record.placeName && <Text style={styles.secondary}>{record.placeName}</Text>}
        {!scheduled && record.image && (
          <Image source={record.image} style={styles.largeImage} accessibilityLabel={record.title} />
        )}
      </SourceCard>
      <Text style={styles.heading}>Why?</Text>
      <Text style={styles.secondary}>
        {scheduled ? 'The calendar records this plan.' : 'The photo records this capture time.'}
      </Text>
    </Screen>
  );
}
