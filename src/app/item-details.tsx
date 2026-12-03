import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, Camera } from 'lucide-react-native';
import { Text } from 'react-native';

import { Badge, Screen, SourceCard, styles } from '@/components/lifecache-ui';
import { PhotoPlaceDetails } from '@/components/photo-place-details';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { recordedClock } from '@/reconstruction/dates';
import { alignPhotoTime } from '@/reconstruction/photo-time';
import { resolveCalendarPlace } from '@/reconstruction/places';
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
    ? state.mode === 'sample' ? recordedClock(record.start) + '–' + recordedClock(record.end) : calendarTimeLabel(record)
    : recordedClock(record.capturedAt);
  const calendarPlace = scheduled && state.mode === 'personal'
    ? resolveCalendarPlace(record.venue, state.places)
    : undefined;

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
        {calendarPlace && <Text style={styles.secondary}>Confirmed place: {calendarPlace.name}</Text>}
        {!scheduled && alignPhotoTime(record).status === 'assumed' && (
          <Text style={styles.secondary}>Assumed time zone for timeline alignment</Text>
        )}
        {!scheduled && record.placeName && <Text style={styles.secondary}>{record.placeName}</Text>}
        {!scheduled && record.image && (
          <Image source={record.image} style={styles.largeImage} accessibilityLabel={record.title} />
        )}
      </SourceCard>
      {!scheduled && state.mode === 'personal' && <PhotoPlaceDetails key={record.id} photo={record} />}
      <Text style={styles.heading}>Why?</Text>
      <Text style={styles.secondary}>
        {scheduled ? 'The calendar records this plan.' : record.capturedAt
          ? 'The photo records this capture time.'
          : 'The photo is available, and its capture time is unknown.'}
      </Text>
    </Screen>
  );
}
