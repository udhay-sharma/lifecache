import { loadSampleDay, reconstructionCases } from '../sample';

const minutesBetween = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / 60000;

test('sample day provides two timed sources, a repeated identity, and one out-of-window photo', () => {
  const { day, records } = loadSampleDay();
  expect([day.getFullYear(), day.getMonth() + 1, day.getDate()]).toEqual([2026, 11, 21]);

  const [plan, station, market, earlier, duplicate] = records;
  if (plan.kind !== 'calendar' || station.kind !== 'photo' || market.kind !== 'photo' ||
      earlier.kind !== 'photo' || duplicate.kind !== 'photo') {
    throw new Error('Unexpected sample source types.');
  }

  expect(duplicate.id).toBe(station.id);
  expect(duplicate.sourceRef).toBe(station.sourceRef);
  expect(new Set(records.map(({ id }) => id)).size).toBe(4);
  expect(station.placeId).toBe(plan.placeId);
  expect(market.placeId).not.toBe(plan.placeId);
  expect(minutesBetween(station.capturedAt, market.capturedAt)).toBe(23);
  expect(minutesBetween(earlier.capturedAt, plan.start)).toBeGreaterThan(0);
  expect(minutesBetween(market.capturedAt, plan.end)).toBeGreaterThan(0);
  expect([station.image, market.image, earlier.image].every(Boolean)).toBe(true);
});

test('separate calendar cases exercise a ten-minute overlap and an ambiguous association', () => {
  const [first, second] = reconstructionCases.calendarOverlap;
  expect(minutesBetween(second.start, first.end)).toBe(10);

  const [a, b, photo] = reconstructionCases.ambiguousGrouping;
  if (a.kind !== 'calendar' || b.kind !== 'calendar' || photo.kind !== 'photo') {
    throw new Error('Unexpected grouping-case source types.');
  }
  expect(photo.placeId).toBeUndefined();
  for (const event of [a, b]) {
    expect(Date.parse(photo.capturedAt)).toBeGreaterThanOrEqual(Date.parse(event.start));
    expect(Date.parse(photo.capturedAt)).toBeLessThan(Date.parse(event.end));
  }
});

test('contradiction input has two observations about three kilometres and thirty seconds apart', () => {
  const [first, second] = reconstructionCases.contradictoryPhotos;
  expect(first.deviceId).toBe(second.deviceId);
  expect(first.deviceId).toBeDefined();
  expect(minutesBetween(first.capturedAt, second.capturedAt)).toBe(0.5);
  const distanceKm = Math.abs(second.coordinates!.latitude - first.coordinates!.latitude) * 111.2;
  expect(distanceKm).toBeCloseTo(3, 1);
});
