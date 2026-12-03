import type { ExpoCalendarEvent } from 'expo-calendar';

import { formatDay } from './dates';
import type { CalendarRecord } from './records';

export function calendarDayBounds(day: Date) {
  const year = day.getFullYear();
  const month = day.getMonth();
  const date = day.getDate();

  return {
    start: new Date(year, month, date).getTime(),
    end: new Date(year, month, date + 1).getTime(),
    // Android stores all-day occurrences as UTC calendar dates.
    allDayStart: Date.UTC(year, month, date),
    allDayEnd: Date.UTC(year, month, date + 1),
  };
}

type CalendarOccurrence = Pick<
  ExpoCalendarEvent,
  'id' | 'calendarId' | 'title' | 'startDate' | 'endDate' | 'allDay' | 'location'
> & { status?: string | null };

export function calendarRecordsForDay(
  occurrences: readonly CalendarOccurrence[],
  day: Date,
): CalendarRecord[] {
  const bounds = calendarDayBounds(day);
  const records = new Map<string, CalendarRecord>();

  for (const occurrence of occurrences) {
    if (occurrence.status === 'canceled') continue;

    const start = new Date(occurrence.startDate);
    const end = new Date(occurrence.endDate);
    const dayStart = occurrence.allDay ? bounds.allDayStart : bounds.start;
    const dayEnd = occurrence.allDay ? bounds.allDayEnd : bounds.end;

    if (!(start.getTime() < dayEnd && end.getTime() > dayStart && end > start)) continue;

    const sourceRef = occurrence.calendarId + ':' + occurrence.id;
    const id = 'calendar:' + sourceRef + ':' + start.toISOString();
    records.set(id, {
      kind: 'calendar',
      id,
      sourceRef,
      title: occurrence.title?.trim() || 'Untitled calendar entry',
      start: start.toISOString(),
      end: end.toISOString(),
      allDay: occurrence.allDay,
      venue: occurrence.location?.trim() || undefined,
    });
  }

  return [...records.values()].sort((a, b) => a.start.localeCompare(b.start));
}

export function localClock(date: Date) {
  return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
}

export function calendarTimeLabel(record: CalendarRecord) {
  if (record.allDay) return 'All day';

  const start = new Date(record.start);
  const end = new Date(record.end);
  if (start.toDateString() === end.toDateString()) {
    return localClock(start) + '–' + localClock(end);
  }

  return formatDay(start) + ' ' + localClock(start) + ' – ' + formatDay(end) + ' ' + localClock(end);
}
