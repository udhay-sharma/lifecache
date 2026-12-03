export type DayPickerProps = { value: Date; onChange: (day: Date) => void };

export function formatDay(date: Date) {
  return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
}

export function recordedClock(iso?: string) {
  return iso ? iso.slice(11, 16) : 'Capture time unavailable';
}
