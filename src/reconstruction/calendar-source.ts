import { Platform } from 'react-native';

import { calendarDayBounds, calendarRecordsForDay } from './calendar-records';
import type { CalendarRecord } from './records';

type CalendarRead =
  | { status: 'ready'; records: CalendarRecord[] }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' };

export async function readCalendar(day: Date): Promise<CalendarRead> {
  if (Platform.OS !== 'android') return { status: 'unavailable' };

  const calendar = await import('expo-calendar');
  let permission = await calendar.getCalendarPermissions();
  if (!permission.granted && permission.canAskAgain) {
    permission = await calendar.requestCalendarPermissions();
  }
  if (!permission.granted) return { status: 'denied', canAskAgain: permission.canAskAgain };

  const calendars = await calendar.getCalendars();
  if (calendars.length === 0) return { status: 'ready', records: [] };

  const { start, end, allDayStart, allDayEnd } = calendarDayBounds(day);
  const events = await calendar.listEvents(
    calendars,
    new Date(Math.min(start, allDayStart)),
    new Date(Math.max(end, allDayEnd)),
  );
  return { status: 'ready', records: calendarRecordsForDay(events, day) };
}
