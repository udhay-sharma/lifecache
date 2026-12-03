import { calendarRecordsForDay, calendarTimeLabel } from '../calendar-records';

const day = new Date(2026, 11, 2);
const local = (date: number, hour: number, minute = 0) => new Date(2026, 11, date, hour, minute);
const base = { calendarId: 'local', title: 'Calendar test', allDay: false, location: null, status: 'confirmed' as const };

test('timed entries overlap the selected local day and retain their full times', () => {
  const records = calendarRecordsForDay([
    { ...base, id: 'ends-at-midnight', startDate: local(1, 22), endDate: local(2, 0) },
    { ...base, id: 'overnight', startDate: local(1, 23, 30), endDate: local(2, 0, 30) },
    { ...base, id: 'regular', startDate: local(2, 9, 30), endDate: local(2, 10, 15), location: 'Library' },
    { ...base, id: 'next-day', startDate: local(3, 0), endDate: local(3, 1) },
  ], day);

  expect(records.map(({ sourceRef }) => sourceRef)).toEqual(['local:overnight', 'local:regular']);
  expect(records[0].start).toBe(local(1, 23, 30).toISOString());
  expect(records[0].end).toBe(local(2, 0, 30).toISOString());
  expect(calendarTimeLabel(records[0])).toMatch(/23:30 .*00:30/);
  expect(calendarTimeLabel(records[1])).toBe('09:30–10:15');
  expect(records[1].venue).toBe('Library');
});

test('all-day entries are selected by calendar date and labelled all day', () => {
  const records = calendarRecordsForDay([
    { ...base, id: 'all-day', allDay: true, startDate: '2026-12-02T00:00:00Z', endDate: '2026-12-03T00:00:00Z' },
    { ...base, id: 'next-all-day', allDay: true, startDate: '2026-12-03T00:00:00Z', endDate: '2026-12-04T00:00:00Z' },
  ], day);

  expect(records).toHaveLength(1);
  expect(records[0].allDay).toBe(true);
  expect(calendarTimeLabel(records[0])).toBe('All day');
});

test('occurrences sharing a series ID remain distinct while repeated inputs appear once', () => {
  const first = { ...base, id: 'series', startDate: local(2, 9), endDate: local(2, 10) };
  const second = { ...first, startDate: local(2, 13), endDate: local(2, 14) };
  const records = calendarRecordsForDay([second, first, first], day);

  expect(records).toHaveLength(2);
  expect(records[0].id).not.toBe(records[1].id);
  expect(records[0].sourceRef).toBe(records[1].sourceRef);
});
