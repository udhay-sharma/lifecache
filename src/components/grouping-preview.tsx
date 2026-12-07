import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from 'react-native-paper';

import { displayTitle, plainReason } from '@/components/display-text';
import { useStyles } from '@/components/lifecache-ui';
import { groupRecords } from '@/reconstruction/grouping';
import type { ConfirmedPlace } from '@/reconstruction/places';
import type { SourceRecord } from '@/reconstruction/records';
import { reconstructionCases, sampleDay } from '@/reconstruction/sample';

function timeNote(photo: { time: { status: string }; possibleDuplicateOf?: string } | undefined) {
  return (photo?.time.status === 'assumed' ? ' · ' + plainReason('Assumed time zone') : '')
    + (photo?.possibleDuplicateOf ? ' · ' + plainReason('Possible duplicate') : '');
}

export function GroupingPreview({ records, places }: {
  records: readonly SourceRecord[];
  places: readonly ConfirmedPlace[];
}) {
  const styles = useStyles();
  const [selection, setSelection] = useState<'imports' | 'sample' | 'overlap'>();
  const result = selection ? groupRecords(
    selection === 'sample' ? sampleDay.records
      : selection === 'overlap' ? reconstructionCases.ambiguousGrouping : records,
    places,
  ) : undefined;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Grouping preview</Text>
      <Button onPress={() => setSelection('imports')}>Preview imports</Button>
      <Button onPress={() => setSelection('sample')}>Preview Sample Day</Button>
      <Button onPress={() => setSelection('overlap')}>Preview overlapping events</Button>
      {result && (
        <View accessibilityLiveRegion="polite">
          <Text style={styles.cardTitle}>
            {selection === 'sample' ? 'Sample Day' : selection === 'overlap' ? 'Overlapping events' : 'Current imports'}
          </Text>
          {selection === 'imports' && records.length === 0 && <Text style={styles.secondary}>No imported records</Text>}
          {result.events.map(({ event, photos }) => (
            <View key={event.id}>
              <Text style={styles.cardTitle}>{event.title}</Text>
              {photos.map(({ photo, match }) => (
                <Text key={photo.record.id} style={styles.secondary}>
                  {displayTitle(photo.record)} · {plainReason(match === 'place' ? 'Place match' : 'Tentative match')}{timeNote(photo)}
                </Text>
              ))}
              {photos.length === 0 && <Text style={styles.secondary}>No matched photos</Text>}
            </View>
          ))}
          {result.allDay.map((event) => (
            <Text key={event.id} style={styles.secondary}>{event.title} · All-day context</Text>
          ))}
          {result.uncertain.map(({ record, photo, candidates }) => (
            <Text key={record.id} style={styles.secondary}>
              {displayTitle(record)} · Uncertain · {candidates.length
                ? candidates.map((event) => event.title).join(' / ')
                : plainReason('Time unavailable')}{timeNote(photo)}
            </Text>
          ))}
          {result.unassigned.map((photo) => (
            <Text key={photo.record.id} style={styles.secondary}>{displayTitle(photo.record)} · Unassigned{timeNote(photo)}</Text>
          ))}
        </View>
      )}
    </View>
  );
}
