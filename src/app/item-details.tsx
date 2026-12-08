import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, Camera } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { displayLabel, displayTitle, plainReason } from '@/components/display-text';
import { TransitionItem } from '@/components/transition-item';
import { ConflictDetails } from '@/components/conflict-details';
import { Badge, OutlineAction, PathChip, Screen, SourceCard, useStyles } from '@/components/lifecache-ui';
import { light, warning } from '@/haptics';
import { PhotoOffset } from '@/components/photo-offset';
import { PhotoPlaceDetails } from '@/components/photo-place-details';
import { calendarTimeLabel } from '@/reconstruction/calendar-records';
import { explainGrouping, explainRecord, type ClaimConfidence } from '@/reconstruction/confidence';
import { recordedClock } from '@/reconstruction/dates';
import { alignPhotoTime } from '@/reconstruction/photo-time';
import { resolveCalendarPlace } from '@/reconstruction/places';
import type { CalendarRecord } from '@/reconstruction/records';
import { useSession } from '@/reconstruction/session';

function SourceConfidence({ claim, explanation }: { claim: string; explanation: ClaimConfidence }) {
  const styles = useStyles();
  const { level, reason } = explanation;
  return (
    <>
      <Text style={styles.cardTitle}>{claim}</Text>
      <Badge tone={level === 'Low' ? 'warning' : 'neutral'}>{level + ' confidence'}</Badge>
      <Text style={styles.secondary}>{plainReason(reason)}</Text>
    </>
  );
}

export default function ItemDetailsScreen() {
  const styles = useStyles();
  const { recordId, gapId, fromTimeline, draft } = useLocalSearchParams<{
    recordId?: string; gapId?: string; fromTimeline?: string; draft?: string;
  }>();
  const editingDraft = draft === '1';
  const { state, dispatch, getTimeline } = useSession(editingDraft);
  const router = useRouter();
  const excluded = recordId !== undefined && state.excludedIds.includes(recordId);
  const record = state.records.find(({ id }) => id === recordId);
  const timeline = useMemo(() => fromTimeline === 'true'
    ? getTimeline(state.excludedIds) : undefined,
  [fromTimeline, getTimeline, state.excludedIds]);
  if (gapId) {
    const gap = timeline?.gaps.get(gapId);
    return gap ? <TransitionItem gap={gap} sample={state.mode === 'sample'} details />
      : <Screen sheet><Text style={styles.secondary}>This gap is no longer in the active timeline.</Text></Screen>;
  }
  const flags = record && timeline?.flags.get(record.id);
  const association = timeline && record?.kind === 'photo' ? explainGrouping(timeline).get(record.id) : undefined;

  if (!record) {
    return <Screen sheet><Text style={styles.secondary}>This source is unavailable.</Text></Screen>;
  }

  const title = displayTitle(record);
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
    <Screen sheet fillHeight>
      {state.mode === 'sample' && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={[styles.heading, detailStyles.title]}>{title}</Text>
      <View style={styles.pathTags}>
        <PathChip tone={scheduled ? 'neutral' : 'evidence'}>{displayLabel(scheduled ? 'Scheduled' : 'Evidence')}</PathChip>
        {excluded && <PathChip dimmed>{displayLabel('Excluded')}</PathChip>}
      </View>
      {flags && <ConflictDetails flags={flags} sample={state.mode === 'sample'} />}
      <SourceCard
        title={scheduled ? 'Calendar entry' : state.mode === 'sample' && !record.image ? 'Sample photo record' : 'Original photo'}
        description={time}
        icon={scheduled ? CalendarDays : Camera}>
        {scheduled && record.venue && <Text style={styles.secondary}>{record.venue}</Text>}
        {calendarPlace && <Text style={styles.secondary}>Confirmed place: {calendarPlace.name}</Text>}
        {!scheduled && alignPhotoTime(record).status === 'assumed' && (
          <Text style={styles.secondary}>{plainReason('Assumed time zone')}</Text>
        )}
        {!scheduled && title !== record.title && <Text style={styles.secondary}>File name: {record.title}</Text>}
        {!scheduled && record.coordinates && (
          <Text style={styles.secondary}>
            Location recorded: {record.coordinates.latitude.toFixed(5)}, {record.coordinates.longitude.toFixed(5)}
          </Text>
        )}
        {!scheduled && record.placeName && <Text style={styles.secondary}>{record.placeName}</Text>}
        {!scheduled && record.image && (
          <Image source={record.image} style={styles.largeImage} accessibilityLabel={title} />
        )}
      </SourceCard>
      {!scheduled && state.mode === 'personal' && ['assumed', 'corrected'].includes(alignPhotoTime(record).status) && (
        <PhotoOffset key={'offset:' + record.id} value={record.selectedOffset}
          onChange={(offset) => dispatch({ type: 'correctOffset', id: record.id, offset })} />
      )}
      {!scheduled && state.mode === 'personal' && <PhotoPlaceDetails key={'place:' + record.id} photo={record} draft={editingDraft} />}
      <Text accessibilityRole="header" style={styles.heading}>Why?</Text>
      <SourceConfidence claim={scheduled ? 'Scheduled time' : 'Capture time'} explanation={sourceConfidence} />
      {association && (
        <>
          <SourceConfidence claim="Calendar match" explanation={association} />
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
      {fromTimeline === 'true' && (
        <View style={detailStyles.bottomAction}>
          <OutlineAction label={displayLabel(excluded ? (scheduled ? 'Restore calendar entry' : 'Restore photo') : 'Exclude from reconstruction')}
            onPress={() => {
              if (excluded) void light();
              else void warning();
              dispatch({ type: 'setExcluded', id: record.id, excluded: !excluded });
              router.back();
            }} />
        </View>
      )}
    </Screen>
  );
}

const detailStyles = StyleSheet.create({
  title: { fontWeight: '600' },
  bottomAction: { marginTop: 'auto' },
});
