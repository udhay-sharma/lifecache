import type { CalendarRecord, PhotoRecord, SourceRecord } from './records';
import { sampleDay } from './sample';

export function verificationDay(): SourceRecord[] {
  const [plan, station, market] = sampleDay.records;
  if (plan.kind !== 'calendar' || station.kind !== 'photo' || market.kind !== 'photo') throw new Error('Missing sample inputs');
  const records: (PhotoRecord | CalendarRecord)[] = [];
  const at = (minutes: number) => '2026-11-21T' + String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0') + ':00+05:30';
  for (let hour = 8; hour < 18; hour++) {
    const start = hour * 60;
    records.push({ ...plan, id: 'plan-' + hour, title: 'Photo walk at ' + hour + ':00', start: at(start), end: at(start + 59) });
    for (let i = 0; i < 10; i++) {
      const source = i < 5 ? station : market;
      const id = 'photo-' + hour + '-' + i;
      records.push({ ...source, id, sourceRef: id, capturedAt: at(start + 5 * i) });
    }
  }
  return records;
}
