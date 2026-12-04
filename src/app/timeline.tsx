import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';

import { Badge, Banner, Screen, TimelineRow, styles } from '@/components/lifecache-ui';
import { calendarTimeLabel, localClock } from '@/reconstruction/calendar-records';
import { explainGrouping, explainRecord } from '@/reconstruction/confidence';
import { formatDay, recordedClock } from '@/reconstruction/dates';
import { reconstructTimeline } from '@/reconstruction/conflicts';
import type { groupRecords } from '@/reconstruction/grouping';
import type { SourceRecord } from '@/reconstruction/records';
import { sampleDay } from '@/reconstruction/sample';
import { useSession } from '@/reconstruction/session';

type BuildState =
  | { status: 'building' | 'error' }
  | { status: 'ready'; result: ReturnType<typeof reconstructTimeline> };

export default function TimelineScreen() {
  const router = useRouter();
  const { example } = useLocalSearchParams<{ example?: string }>();
  const { state } = useSession();
  const { records, places } = state;
  const isSample = state.mode === 'sample';
  const [build, setBuild] = useState<BuildState>({ status: 'building' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Give the native screen a frame to display its loading state and respond to Back.
    const frame = requestAnimationFrame(() => {
      try {
        setBuild({ status: 'ready', result: reconstructTimeline(records, places, isSample) });
      } catch {
        setBuild({ status: 'error' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [records, places, isSample, attempt]);

  const result = build.status === 'ready' ? build.result : undefined;
  const confidenceByRecord = result ? explainGrouping(result) : undefined;

  function openSource(recordId: string) {
    router.push({ pathname: '/item-details', params: { recordId, fromTimeline: 'true' } });
  }

  function renderRow(record: SourceRecord, association?: string, alignedTime?: number) {
    const time = record.kind === 'calendar'
      ? isSample && !record.allDay
        ? recordedClock(record.start) + '–' + recordedClock(record.end)
        : calendarTimeLabel(record)
      : !isSample && alignedTime !== undefined
        ? localClock(new Date(alignedTime))
        : recordedClock(record.capturedAt);
    return (
      <TimelineRow
        key={record.id}
        record={record}
        time={time}
        association={association}
        flags={result?.flags.get(record.id)}
        reason={(confidenceByRecord?.get(record.id) ?? explainRecord(record)).reason}
        onPress={() => openSource(record.id)}
      />
    );
  }

  const title = isSample ? (example === 'conflicts' ? 'Conflict examples' : sampleDay.title) : formatDay(state.day);
  const empty = records.length === 0;
  const noCalendar = result && result.events.length === 0 && result.allDay.length === 0;

  return (
    <Screen>
      {isSample && <Badge>Sample data</Badge>}
      <Text accessibilityRole="header" style={styles.hero}>
        {build.status === 'building' && !empty ? 'Building your timeline' : title}
      </Text>
      {empty ? (
        <>
          <Banner>Add photos or calendar entries to build a timeline.</Banner>
          <Button onPress={() => router.back()}>Back to sources</Button>
        </>
      ) : build.status === 'building' ? (
        <View style={styles.cardTop} accessibilityLiveRegion="polite">
          <ActivityIndicator />
          <Text style={styles.secondary}>Aligning times and grouping events…</Text>
        </View>
      ) : build.status === 'error' ? (
        <>
          <Banner>Could not build your timeline. Your selections are still available.</Banner>
          <Button onPress={() => {
            setBuild({ status: 'building' });
            setAttempt((count) => count + 1);
          }}>Try again</Button>
        </>
      ) : result && (
        <>
          {noCalendar && <Text style={styles.secondary}>No calendar entries to group these records.</Text>}
          {result.events.map(({ event, photos }) => (
            <View key={event.id} style={styles.timelineSection}>
              {renderRow(event)}
              {photos.map(({ photo, match }) => renderRow(
                photo.record,
                photoNote(photo, match === 'place' ? 'Place match' : 'Tentative match'),
                photo.time.milliseconds,
              ))}
            </View>
          ))}
          {result.allDay.length > 0 && (
            <View style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>All-day plans</Text>
              {result.allDay.map((event) => renderRow(event))}
            </View>
          )}
          {result.unassigned.length > 0 && (
            <View style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>Unassigned</Text>
              {result.unassigned.map((photo) => renderRow(photo.record, photoNote(photo), photo.time.milliseconds))}
            </View>
          )}
          {result.uncertain.length > 0 && (
            <View style={styles.timelineSection}>
              <Text accessibilityRole="header" style={styles.heading}>Uncertain</Text>
              {result.uncertain.map(({ record, photo, candidates }) => renderRow(
                record,
                photoNote(photo, candidates.length > 0
                  ? 'Could fit ' + candidates.map((event) => event.title).join(' or ')
                  : 'Time unavailable'),
                photo?.time.milliseconds,
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function photoNote(
  photo: ReturnType<typeof groupRecords>['unassigned'][number] | undefined,
  match?: string,
) {
  const notes = [];
  if (match) notes.push(match);
  if (photo?.time.status === 'assumed') notes.push('Assumed time zone');
  if (photo?.possibleDuplicateOf) notes.push('Possible duplicate');
  return notes.join(' · ');
}
