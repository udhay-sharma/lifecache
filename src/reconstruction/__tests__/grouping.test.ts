import { groupRecords } from '../grouping';
import type { CalendarRecord, PhotoRecord } from '../records';
import { reconstructionCases, sampleDay } from '../sample';

function photo(id: string, capturedAt?: string, extras: Partial<PhotoRecord> = {}): PhotoRecord {
  return { id, kind: 'photo', title: id, sourceRef: id, capturedAt, ...extras };
}

const event: CalendarRecord = {
  id: 'event',
  kind: 'calendar',
  title: 'Event',
  sourceRef: 'event',
  start: '2026-11-21T10:00:00Z',
  end: '2026-11-21T11:00:00Z',
};

test('orders photos by aligned instant and preserves their recorded values', () => {
  const later = photo('later', '2026-11-21T10:10:00Z');
  const earlier = photo('earlier', '2026-11-21T15:35:00', { sourceOffset: '+05:30' });
  const result = groupRecords([later, event, earlier]);

  expect(result.events[0].photos.map(({ photo }) => photo.record)).toEqual([earlier, later]);
  expect(earlier.capturedAt).toBe('2026-11-21T15:35:00');
});

test('marks an assumed zone and keeps photos with no time inspectable', () => {
  const clock = '2026-11-21T15:35:00';
  const assumed = photo('assumed', clock);
  const missing = photo('missing');
  const result = groupRecords([assumed, missing]);
  expect(result.unassigned[0].time).toEqual({
    status: 'assumed',
    milliseconds: new Date(2026, 10, 21, 15, 35).getTime(),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  expect(result.uncertain).toMatchObject([{ record: missing, reason: 'missing-time' }]);
});

test('counts stable source IDs and identical content hashes once', () => {
  const first = photo('first', '2026-11-21T10:00:00Z', { contentHash: 'same' });
  const repeat = { ...first };
  const copy = photo('copy', '2026-11-21T10:00:00Z', { contentHash: 'same' });
  expect(groupRecords([first, repeat, copy]).unassigned.map(({ record }) => record)).toEqual([first]);
});

test('retains distinct burst shots with stable IDs despite matching metadata', () => {
  const metadata = { width: 300, height: 200, fileSize: 12000 };
  const first = photo('first', '2026-11-21T10:00:00Z', metadata);
  const second = photo('second', '2026-11-21T10:00:02Z', metadata);
  const result = groupRecords([second, first]);
  expect(result.unassigned.map(({ record }) => record)).toEqual([first, second]);
  expect(result.unassigned[1].possibleDuplicateOf).toBeUndefined();
});

test('marks possible duplicates within two seconds without removing either photo', () => {
  const metadata = { width: 300, height: 200, fileSize: 12000, stableSourceId: false };
  const first = photo('first', '2026-11-21T10:00:00Z', metadata);
  const second = photo('second', '2026-11-21T10:00:02Z', metadata);
  const later = photo('later', '2026-11-21T10:00:05Z', metadata);
  const different = photo('different', '2026-11-21T10:00:06Z', { ...metadata, fileSize: 13000 });
  const result = groupRecords([different, later, second, first]);
  expect(result.unassigned.map(({ record, possibleDuplicateOf }) => [record.id, possibleDuplicateOf]))
    .toEqual([['first', undefined], ['second', 'first'], ['later', undefined], ['different', undefined]]);
});

test('matches the event start, excludes the end and treats all-day plans as context', () => {
  const start = photo('start', event.start);
  const end = photo('end', event.end);
  const after = photo('one minute later', '2026-11-21T11:01:00Z');
  const allDay = { ...event, id: 'all-day', allDay: true, end: '2026-11-22T00:00:00Z' };
  const result = groupRecords([after, end, allDay, start, event]);
  expect(result.events[0].photos).toMatchObject([{ photo: { record: start }, match: 'time-only' }]);
  expect(result.unassigned.map(({ record }) => record)).toEqual([end, after]);
  expect(result.allDay).toEqual([allDay]);
});

test('groups the Sample Day records with the expected support', () => {
  const result = groupRecords(sampleDay.records);
  expect(result.duplicateCount).toBe(1);
  expect(result.events.map(({ event, photos }) => [
    event.id,
    photos.map(({ photo, match }) => [photo.record.id, match]),
  ])).toEqual([['photo-walk', [['station-photo', 'place'], ['market-photo', 'time-only']]]]);
  expect(result.unassigned.map(({ record }) => record.id)).toEqual(['earlier-photo']);
  expect(result.uncertain).toEqual([]);
});

test('leaves a photo with competing event matches uncertain', () => {
  const result = groupRecords(reconstructionCases.ambiguousGrouping);
  expect(result.uncertain).toMatchObject([{
    record: { id: 'ambiguous-photo' },
    reason: 'overlapping-events',
    candidates: [{ id: 'ambiguous-a' }, { id: 'ambiguous-b' }],
  }]);
});

test('uses a unique confirmed place alias to resolve an overlap', () => {
  const coordinates = { latitude: 10, longitude: 20 };
  const first = { ...event, venue: 'Main hall' };
  const second = { ...event, id: 'second', venue: 'Studio' };
  const image = photo('image', '2026-11-21T10:30:00Z', { coordinates });
  const result = groupRecords([first, second, image], [{
    id: 'hall',
    name: 'Auditorium',
    aliases: ['Auditorium', 'Main hall'],
    radiusMeters: 75,
    coordinates,
  }]);
  expect(result.events[0].photos).toMatchObject([{ photo: { record: image }, match: 'place' }]);
  expect(result.events[1].photos).toEqual([]);
  expect(result.uncertain).toEqual([]);
});
