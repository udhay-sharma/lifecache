import { calendarVenueSuggestions, confirmPlace, resolveCalendarPlace, resolvePhotoPlace } from '../places';
import type { CalendarRecord, PhotoRecord } from '../records';

const pinned = { latitude: 0.1, longitude: 0.1 };
const photo: PhotoRecord = {
  kind: 'photo',
  id: 'photo-example',
  sourceRef: 'example',
  title: 'Example photo',
  capturedAt: '2026-12-03T14:12:00',
  sourceOffset: '+05:30',
  coordinates: pinned,
};

const event: CalendarRecord = {
  kind: 'calendar',
  id: 'event-example',
  sourceRef: 'example',
  title: 'Example event',
  start: '2026-12-03T08:30:00Z',
  end: '2026-12-03T09:00:00Z',
  venue: 'Conference Hall',
};

test('a nearby photo and two confirmed calendar names resolve to one unchanged place ID', () => {
  const places = confirmPlace([], pinned, 'Conference Hall');
  const nearby = { latitude: 0.1, longitude: 0.1003 };
  const updated = confirmPlace(places, nearby, 'Main Auditorium');

  expect(updated).toHaveLength(1);
  expect(updated[0].name).toBe('Conference Hall');
  expect(updated[0].coordinates).toEqual(pinned);
  expect(resolvePhotoPlace({ ...photo, coordinates: nearby }, updated)?.id).toBe(places[0].id);
  expect(resolveCalendarPlace(' conference   hall ', updated)?.id).toBe(places[0].id);
  expect(resolveCalendarPlace('Main Auditorium', updated)?.id).toBe(places[0].id);
});

test('missing, distant, and ambiguous locations stay unresolved', () => {
  const first = confirmPlace([], pinned, 'West entrance');
  const places = confirmPlace(first, { latitude: 0.1, longitude: 0.1011 }, 'East entrance');
  const between = { latitude: 0.1, longitude: 0.10055 };

  expect(resolvePhotoPlace({ ...photo, coordinates: undefined }, places)).toBeUndefined();
  expect(resolvePhotoPlace({ ...photo, coordinates: { latitude: 1, longitude: 1 } }, places)).toBeUndefined();
  expect(resolvePhotoPlace({ ...photo, coordinates: between }, places)).toBeUndefined();
  expect(confirmPlace(places, between, 'Common entrance')).toBe(places);
  expect(resolveCalendarPlace('Unknown place', places)).toBeUndefined();
});

test('venue suggestions come only from overlapping timed calendar records', () => {
  const records = [
    event,
    { ...event, allDay: true, venue: 'All-day venue' },
    { ...event, end: '2026-12-03T08:42:00Z', venue: 'Already finished' },
    { ...event, start: '2026-12-03T08:45:00Z', venue: 'Not yet started' },
    { ...event, venue: ' conference hall ' },
    { ...event, venue: undefined },
  ];

  expect(calendarVenueSuggestions(photo, records)).toHaveLength(1);
  expect(calendarVenueSuggestions(photo, [event])).toEqual(['Conference Hall']);
  expect(calendarVenueSuggestions({ ...photo, capturedAt: undefined }, records)).toEqual([]);
});
