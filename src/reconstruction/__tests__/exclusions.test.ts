import { createTimelineCache, describeChanges } from '../exclusions';
import { reconstructionCases, sampleDay } from '../sample';

test('excluding the market photo clears its venue flag and retains the original evidence', () => {
  const { records } = sampleDay;
  const get = createTimelineCache(records, [], true);
  const original = get([]);
  const rebuilt = get(['market-photo']);
  expect(original.flags.get('photo-walk')).toHaveLength(1);
  expect(rebuilt.flags.size).toBe(0);
  expect(rebuilt.events[0].photos.map(({ photo }) => photo.record.id)).toEqual(['station-photo']);
  expect(records.some((r) => r.id === 'market-photo')).toBe(true);
  expect(describeChanges(original, rebuilt, records)).toEqual([
    'Cleared “Differs from schedule” for Market Square photo and Photo walk.',
    'Removed Possible transition for Station Square photo and Market Square photo.',
    'Added Insufficient evidence for Station Square photo.',
  ]);
});

test('restoring and excluding again use the correct result and direction each time', () => {
  const { records } = sampleDay;
  const get = createTimelineCache(records, [], true);
  const baseline = get([]);
  for (let cycle = 0; cycle < 2; cycle++) {
    const excluded = get(['market-photo']);
    const restored = get([]);
    expect(restored).toBe(baseline);
    expect(restored.flags.get('market-photo')).toHaveLength(1);
    expect(describeChanges(excluded, restored, records)).toEqual([
      'Added “Differs from schedule” for Market Square photo and Photo walk.',
      'Removed Insufficient evidence for Station Square photo.',
      'Added Possible transition for Station Square photo and Market Square photo.',
    ]);
    expect(describeChanges(restored, restored, records)).toEqual([]);
  }
});

test('cache keys ignore ID order and repeats, and a new revision gets independent results', () => {
  const get = createTimelineCache(sampleDay.records, [], true);
  const ids = ['market-photo', 'station-photo'];
  const excluded = get(ids);
  expect(get(['station-photo', 'market-photo', 'market-photo'])).toBe(excluded);
  expect(ids).toEqual(['market-photo', 'station-photo']);
  expect(excluded.events[0].photos).toHaveLength(0);
  const newInputs = createTimelineCache(reconstructionCases.calendarOverlap, [], true);
  expect(newInputs(ids).events).toHaveLength(2);
});

test('excluding a competing event explains the surviving photo association', () => {
  const records = reconstructionCases.ambiguousGrouping;
  const get = createTimelineCache(records, [], true);
  const original = get([]);
  const rebuilt = get([records[0].id]);
  const changes = describeChanges(original, rebuilt, records);
  expect(changes.some((line) => line.includes('Unlabelled photo') && line.includes('time alone'))).toBe(true);
  const empty = get(records.map((record) => record.id));
  expect(empty.events).toHaveLength(0);
  expect(empty.unassigned).toHaveLength(0);
  expect(get([])).toBe(original);
});
