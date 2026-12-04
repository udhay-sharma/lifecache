import { reconstructTimeline } from '../conflicts';
import { groupRecords } from '../grouping';
import { inferTransitions } from '../inference';
import { confirmPlace } from '../places';
import type { PhotoRecord } from '../records';
import { sampleDay } from '../sample';

const plan = sampleDay.records.find((r) => r.kind === 'calendar')!;
const photos = sampleDay.records.filter((record) => record.kind === 'photo');
const station = photos.find((photo) => photo.id === 'station-photo')!;
const market = photos.find((photo) => photo.id === 'market-photo')!;

test('Sample Day yields exactly one bounded transition with both source records', () => {
  const timeline = reconstructTimeline(sampleDay.records, [], true);
  const gaps = [...timeline.gaps.values()];
  expect(gaps).toHaveLength(1);
  expect(gaps[0]).toMatchObject({ label: 'Inferred', eventId: plan.id, photos: [station, market],
    bounds: [Date.parse(station.capturedAt!), Date.parse(market.capturedAt!)] });
});

test('a lone photo leaves the outing open without inventing a second time', () => {
  const gaps = reconstructTimeline([plan, station], [], true).gaps;
  expect([...gaps.values()]).toMatchObject([{ label: 'Insufficient evidence', photos: [station] }]);
  expect([...gaps.values()][0].bounds).toBeUndefined();
});

test.each([[4, false], [5, true], [60, true], [61, false]] as const)('checks the inclusive window at %i minutes', (minutes, eligible) => {
  const instant = Date.parse(station.capturedAt!);
  const second = { ...market, capturedAt: new Date(instant + minutes * 60_000).toISOString() };
  const event = { ...plan, end: new Date(instant + 120 * 60_000).toISOString() };
  const gaps = reconstructTimeline([event, station, second], [], true).gaps;
  expect([...gaps.values()][0].label).toBe(eligible ? 'Inferred' : 'Insufficient evidence');
});

test('unconfirmed places, the same place, or an assumed time leave the gap open', () => {
  const start = new Date(2026, 10, 21, 14, 18).getTime();
  const event = { ...plan, start: new Date(start - 60_000).toISOString(), end: new Date(start + 30 * 60_000).toISOString() };
  const first = { ...station, capturedAt: new Date(start).toISOString() };
  for (const other of [
    { ...market, placeId: undefined, capturedAt: new Date(start + 23 * 60_000).toISOString() },
    { ...market, placeId: station.placeId, capturedAt: new Date(start + 23 * 60_000).toISOString() },
    { ...market, capturedAt: '2026-11-21T14:41:00', sourceOffset: undefined },
  ]) {
    const gaps = reconstructTimeline([event, first, other], [], true).gaps;
    expect([...gaps.values()][0].label).toBe('Insufficient evidence');
  }
});

test('a competing observation, an intervening event, or model abstention blocks the suggestion', () => {
  const group = groupRecords([plan, station, market]);
  const flags = new Map([[station.id, [{ label: 'Possible evidence conflict' as const,
    confidence: 'Medium' as const, sources: [station, market] as [PhotoRecord, PhotoRecord], reason: 'Conflicting observations.' }]]]);
  expect([...inferTransitions(group, flags, [], true).values()][0].label).toBe('Insufficient evidence');
  expect([...inferTransitions(group, new Map(), [], true, () => false).values()][0].label).toBe('Insufficient evidence');
  const other = { ...plan, id: 'intervening', start: '2026-11-21T14:25:00+05:30', end: '2026-11-21T14:30:00+05:30' };
  expect([...reconstructTimeline([plan, station, market, other], [], true).gaps.values()]
    .some((gap) => gap.label === 'Inferred')).toBe(false);
});

test('personal photos use confirmed session places and a venue anchor', () => {
  const a = { ...station, placeId: undefined, placeName: undefined };
  const b = { ...market, placeId: undefined, placeName: undefined };
  const event = { ...plan, placeId: undefined, venue: 'Station' };
  const places = confirmPlace(confirmPlace([], a.coordinates!, 'Station'), b.coordinates!, 'Market');
  const supported = reconstructTimeline([event, a, b], places, false);
  expect([...supported.gaps.values()][0].label).toBe('Inferred');
  const weak = reconstructTimeline([{ ...event, venue: 'Unknown venue' }, a, b], places, false);
  expect([...weak.gaps.values()][0].label).toBe('Insufficient evidence');
});
