import { explainGrouping, explainRecord } from '../confidence';
import { groupRecords } from '../grouping';
import { reconstructionCases, sampleDay } from '../sample';

const [event, station, market, earlier] = sampleDay.records;

test('a calendar entry supports its scheduled time with high confidence', () => {
  expect(explainRecord(event)).toEqual({
    level: 'High',
    reason: 'The calendar records these times for the scheduled plan.',
    sourceIds: [event.id],
  });
});

test('recorded photo time and event matching have separate confidence', () => {
  const explanations = explainGrouping(groupRecords(sampleDay.records));
  expect(explainRecord(station)).toMatchObject({ level: 'High', sourceIds: [station.id] });
  expect(explanations.get(station.id)).toMatchObject({
    level: 'Medium',
    sourceIds: [station.id, event.id],
  });
  expect(explanations.get(market.id)).toEqual({
    level: 'Low',
    reason: 'The photo overlaps the calendar entry by time alone.',
    sourceIds: [market.id, event.id],
  });
});

test('an assumed zone lowers confidence in the aligned time and its place match', () => {
  if (station.kind !== 'photo' || event.kind !== 'calendar') throw new Error('Unexpected fixture');
  const photo = { ...station, capturedAt: '2026-11-21T14:18:00', sourceOffset: undefined };
  const localEvent = {
    ...event,
    start: new Date(2026, 10, 21, 14, 0).toISOString(),
    end: new Date(2026, 10, 21, 14, 45).toISOString(),
  };
  expect(explainRecord(photo)).toMatchObject({ level: 'Medium', reason: expect.stringContaining('no offset') });
  expect(explainGrouping(groupRecords([localEvent, photo])).get(photo.id)).toMatchObject({
    level: 'Low',
    reason: expect.stringContaining('assumed time zone'),
    sourceIds: [photo.id, localEvent.id],
  });
});

test('unassigned, overlapping, and missing-time claims have distinct reasons', () => {
  expect(explainGrouping(groupRecords(sampleDay.records)).get(earlier.id)).toMatchObject({
    level: 'Low',
    reason: 'No timed calendar entry overlaps the capture time.',
    sourceIds: [earlier.id],
  });
  const [first, second, photo] = reconstructionCases.ambiguousGrouping;
  expect(explainGrouping(groupRecords([first, second, photo])).get(photo.id)).toMatchObject({
    level: 'Low',
    reason: expect.stringContaining('multiple calendar entries'),
    sourceIds: [photo.id, first.id, second.id],
  });
  if (station.kind !== 'photo') throw new Error('Unexpected fixture');
  expect(explainRecord({ ...station, capturedAt: undefined })).toMatchObject({
    level: 'Low',
    reason: 'The original photo has no usable capture time.',
  });
});
