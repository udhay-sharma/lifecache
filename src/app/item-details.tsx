import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, Camera } from 'lucide-react-native';
import { useMemo } from 'react';
import { Text } from 'react-native';

import { ConflictDetails } from '@/components/conflict-details';
import { Badge, Screen, SourceCard, styles } from '@/components/lifecache-ui';
import { PhotoPlaceDetails } from '@/components/photo-place-details';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { explainGrouping, explainRecord, type ClaimConfidence } from '@/reconstruction/confidence';
import { recordedClock } from '@/reconstruction/dates';
import { reconstructTimeline } from '@/reconstruction/conflicts';
import { alignPhotoTime } from '@/reconstruction/photo-time';
import { resolveCalendarPlace } from '@/reconstruction/places';
import type { CalendarRecord } from '@/reconstruction/records';
import { useSession } from '@/reconstruction/session';

function SourceConfidence({ claim, explanation }: { claim: string; explanation: ClaimConfidence }) {
  const { level, reason } = explanation;
  return (
    <>
      <Text style={styles.cardTitle}>{claim}</Text>
      <Badge tone={level === 'Low' ? 'warning' : 'neutral'}>{level + ' confidence'}</Badge>
      <Text style={styles.secondary}>{reason}</Text>
    </>
  );
}

export default function ItemDetailsScreen() {
  const { recordId, fromTimeline } = useLocalSearchParams<{ recordId: string; fromTimeline?: string }>();
  const { state } = useSession();
  const record = state.records.find(({ id }) => id === recordId);
  const timeline = useMemo(() => fromTimeline === 'true'
    ? reconstructTimeline(state.records, state.places, state.mode === 'sample') : undefined,
  [fromTimeline, state.records, state.places, state.mode]);
  const flags = timeline?.flags.get(recordId);
  const association = timeline && record?.kind === 'photo' ? explainGrouping(timeline).get(recordId) : undefined;

  if (!record) {
    return <Screen><Text style={styles.secondary}>This source is unavailable.</Text></Screen>;
  }

  const scheduled = record.kind === 'calendar';
  const sourceConfidence = explainRecord(record);
  const linkedEntries = state.records.filter((entry): entry is CalendarRecord =>
    entry.kind === 'calendar' && association?.sourceIds.includes(entry.id) === true);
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
      {flags && <ConflictDetails flags={flags} sample={state.mode === 'sample'} />}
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
      <Text accessibilityRole="header" style={styles.heading}>Why?</Text>
      <SourceConfidence claim={scheduled ? 'Scheduled time' : 'Capture time'} explanation={sourceConfidence} />
      {association && (
        <>
          <SourceConfidence claim="Event association" explanation={association} />
          {linkedEntries.map((entry) => (
            <SourceCard
              key={entry.id}
              title={entry.title}
              description={state.mode === 'sample'
                ? recordedClock(entry.start) + '–' + recordedClock(entry.end)
                : calendarTimeLabel(entry)}
              icon={CalendarDays}>
              <Text style={styles.secondary}>Calendar entry</Text>
            </SourceCard>
          ))}
        </>
      )}
    </Screen>
  );
}
