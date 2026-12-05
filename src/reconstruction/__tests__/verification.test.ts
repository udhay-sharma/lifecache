import { reconstructTimeline } from '../conflicts';
import { explainRecord } from '../confidence';
import { verificationDay } from '../verification-day';
import type { CalendarRecord, PhotoRecord } from '../records';

test('a selected capture offset changes grouping while retaining the original clock and provenance', () => {
  const plan: CalendarRecord = { kind: 'calendar', id: 'plan', title: 'Appointment', sourceRef: 'plan',
    start: '2026-12-05T10:00:00Z', end: '2026-12-05T10:30:00Z' };
  const photo: PhotoRecord = { kind: 'photo', id: 'photo', sourceRef: 'photo', title: 'Photo',
    capturedAt: '2026-12-05T15:45:00', selectedOffset: '+05:30' };
  const within = reconstructTimeline([plan, photo], [], false);
  expect(within.events[0].photos[0].photo.time.status).toBe('corrected');
  expect(explainRecord(photo).reason).toContain('UTC+05:30');
  expect(reconstructTimeline([plan, { ...photo, selectedOffset: '+00:00' }], [], false).unassigned).toHaveLength(1);
  expect(photo.capturedAt).toBe('2026-12-05T15:45:00');
  expect(photo.sourceOffset).toBeUndefined();
});

test('the timing example reconstructs all 100 prepared photos under ten timed plans without duplicate removal', () => {
  const result = reconstructTimeline(verificationDay(), [], true);
  expect(result.events).toHaveLength(10);
  expect(result.events.flatMap((event) => event.photos)).toHaveLength(100);
  expect(result.duplicateCount).toBe(0);
});
