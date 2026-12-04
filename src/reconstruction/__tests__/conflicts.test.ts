import { reconstructTimeline } from '../conflicts';
import { photoRecordFromAsset } from '../photo-records';
import { confirmPlace } from '../places';
import type { CalendarRecord, PhotoRecord } from '../records';
import { reconstructionCases, sampleDay } from '../sample';

const { calendarOverlap, contradictoryPhotos } = reconstructionCases;

test('links both timed plans for their ten-minute overlap', () => {
  const [a, b] = calendarOverlap;
  const { flags } = reconstructTimeline([b, a], [], true);
  const expected = { label: 'Scheduling conflict', confidence: 'High', sources: [a, b], reason: expect.stringContaining('10 min') };
  expect(flags.get(a.id)).toEqual([expected]);
  expect(flags.get(b.id)).toEqual([expected]);
});

test('one full minute qualifies, touching, shorter, and all-day intervals do not', () => {
  const [a, b] = calendarOverlap;
  function flagged(next: CalendarRecord) {
    return reconstructTimeline([a, next], [], true).flags.size;
  }
  expect(flagged({ ...b, start: '2026-11-21T09:39:00+05:30' })).toBe(2);
  expect(flagged({ ...b, start: '2026-11-21T09:39:01+05:30' })).toBe(0);
  expect(flagged({ ...b, start: a.end })).toBe(0);
  expect(flagged({ ...b, allDay: true })).toBe(0);
});

test('only the differently located sample photo flags the scheduled venue', () => {
  const { flags } = reconstructTimeline(sampleDay.records, [], true);
  expect([...flags.keys()].sort()).toEqual(['market-photo', 'photo-walk']);
  expect(flags.get('market-photo')).toMatchObject([{ label: 'Differs from schedule',
    sources: [{ id: 'market-photo' }, { id: 'photo-walk' }], reason: expect.stringContaining('Market Square') }]);
});

test('real comparisons require uniquely resolved, distinct confirmed places', () => {
  const [event, station, market] = sampleDay.records;
  if (event.kind !== 'calendar' || station.kind !== 'photo' || market.kind !== 'photo'
    || !station.coordinates || !market.coordinates) throw new Error('Unexpected sample');
  const stationOnly = confirmPlace([], station.coordinates, 'Station');
  const places = confirmPlace(confirmPlace(stationOnly, station.coordinates, 'Platform'), market.coordinates, 'Market');
  const plan = { ...event, venue: 'Platform' };
  const compare = (image: PhotoRecord) => reconstructTimeline([plan, image], places, false).flags;
  expect(compare(market).get(market.id)).toMatchObject([{ label: 'Differs from schedule',
    sources: [{ id: market.id }, { id: event.id }] }]);
  expect(compare(station).size).toBe(0);
  expect(compare({ ...market, coordinates: undefined }).size).toBe(0);
  expect(reconstructTimeline([plan, market], [], false).flags.size).toBe(0);
});

test('shows distance, elapsed time, margin and adjusted speed for two comparable observations', () => {
  const [a, b] = contradictoryPhotos;
  const { flags } = reconstructTimeline([a, b], [], true);
  const [flag] = flags.get(a.id) ?? [];
  expect(flag).toMatchObject({ label: 'Possible evidence conflict', sources: [a, b] });
  expect(flags.get(b.id)).toEqual([flag]);
  expect(flag.reason).toMatch(/3000 m apart in 30 s/);
  expect(flag.reason).toMatch(/100 m margin.*348(\.\d+)? km\/h/);
});

test('skips different or unknown cameras, missing metadata, equal instants and slower travel', () => {
  const [a, b] = contradictoryPhotos;
  for (const changed of [
    { ...b, deviceId: 'another' }, { ...b, deviceId: undefined }, { ...b, coordinates: undefined },
    { ...b, capturedAt: a.capturedAt }, { ...b, capturedAt: undefined },
    { ...b, capturedAt: '2026-11-21T16:00:30', sourceOffset: undefined },
    { ...b, capturedAt: '2026-11-21T16:02:00+05:30' }, { ...b, coordinates: a.coordinates },
  ]) {
    const result = reconstructTimeline([a, changed], [], true);
    expect(result.flags.size).toBe(0);
    expect(result.unassigned.length + result.uncertain.length).toBe(2);
  }
});

test('camera make and model alone do not establish a shared device', () => {
  const asset = { assetId: 'a', uri: 'file:///photo', width: 20, height: 20,
    exif: { Make: 'Example', Model: 'Camera' } };
  expect(photoRecordFromAsset(asset).deviceId).toBeUndefined();
  expect(photoRecordFromAsset({ ...asset, exif: { ...asset.exif, BodySerialNumber: '0000' } }).deviceId).toBeUndefined();
  expect(photoRecordFromAsset({ ...asset, exif: { ...asset.exif, BodySerialNumber: 'camera-42' } }).deviceId).toBeTruthy();
});
