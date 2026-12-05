import cases from '../../../scripts/transition-cases.json';
import { reconstructTimeline } from '../conflicts';
import { trainedTransition } from '../transition-model';
import model from '../transition-model-v1.json';
import type { CalendarRecord, PhotoRecord } from '../records';

const { DecisionTreeClassifier } = jest.requireActual('ml-cart');
const reference = DecisionTreeClassifier.load(model.classifier);

test('the bundled evaluator agrees with CART and the separate held-out labels', () => {
  expect(model.trainingCount).toBe(cases.training.length);
  expect(model.featureOrder).toEqual(cases.columns.slice(0, 3));
  const trainingRows = new Set(cases.training.map((row) => JSON.stringify(row.slice(0, 3))));
  for (const [minutes, distance, matches, label] of cases.heldOut) {
    if (minutes === null || matches === null) throw new Error('Invalid evaluation case');
    expect(trainingRows.has(JSON.stringify([minutes, distance, matches]))).toBe(false);
    const actual = trainedTransition({ elapsedMinutes: minutes, distanceMeters: distance ?? undefined, placeMatches: matches });
    expect(Number(actual)).toBe(reference.predict([[minutes, distance ?? model.unknownDistance, matches]])[0]);
    expect(Number(actual)).toBe(label);
  }
});

test('equality goes to the same child as the reference classifier at the distance split', () => {
  const split = model.classifier.root.right.splitValue;
  for (const distance of [split - 1, split, split + 1]) {
    const actual = trainedTransition({ elapsedMinutes: 30, distanceMeters: distance, placeMatches: 1 });
    expect(Number(actual)).toBe(reference.predict([[30, distance, 1]])[0]);
  }
});

test('a separate outing reaches the trained model, which can abstain on an eligible pair', () => {
  const plan: CalendarRecord = { id: 'evening', kind: 'calendar', sourceRef: 'plan', title: 'Evening visit',
    start: '2026-08-10T17:00:00Z', end: '2026-08-10T18:00:00Z', placeId: 'park' };
  const a: PhotoRecord = { id: 'a', kind: 'photo', sourceRef: 'a', title: 'Park photo',
    capturedAt: '2026-08-10T17:04:00Z', placeId: 'park', coordinates: { latitude: 1, longitude: 1 } };
  const b: PhotoRecord = { ...a, id: 'b', sourceRef: 'b', title: 'Second photo',
    capturedAt: '2026-08-10T17:33:00Z', placeId: 'waterfront', coordinates: { latitude: 1.01, longitude: 1 } };
  const run = (records: (CalendarRecord | PhotoRecord)[]) => [...reconstructTimeline(records, [], true).gaps.values()][0];
  expect(run([plan, a, b])).toMatchObject({ label: 'Inferred', modelVersion: model.version, photos: [a, b] });
  expect(run([plan, a, { ...b, coordinates: { latitude: 1.5, longitude: 1 } }])).toMatchObject({
    label: 'Insufficient evidence', modelVersion: model.version,
  });
  expect(run([plan, a]).modelVersion).toBeUndefined();
});
