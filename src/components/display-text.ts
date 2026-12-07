import { recordedClock } from '@/reconstruction/dates';
import type { PhotoRecord, SourceRecord } from '@/reconstruction/records';

export function displayLabel(label: string) {
  if (label === 'Evidence') return 'Direct evidence';
  if (label === 'Inferred') return 'AI guess';
  return label;
}

const reasons: ReadonlyMap<string, string> = new Map([
  ['The calendar entry has no usable time range.', 'This calendar entry has no clear start and end time.'],
  ['The calendar marks this as an all-day plan.', 'Your calendar lists this as an all-day plan.'],
  ['The calendar records these times for the scheduled plan.', 'These are the times on your calendar.'],
  ['The original photo metadata records the capture time and its time zone.', 'The photo records when it was taken and its time zone.'],
  ['The photo records a capture time, and alignment uses the phone time zone because the photo has no offset.', 'The photo records a time but no time zone, so the app uses your phone’s setting.'],
  ['The original photo has no usable capture time.', 'The photo does not say when it was taken.'],
  ['The places match, and the photo overlaps the calendar entry using an assumed time zone.', 'The place matches. The time matches if the photo was taken in your phone’s time zone.'],
  ['The photo falls within the scheduled time and matches the calendar venue.', 'The photo was taken during your event at the place on your calendar.'],
  ['Using the phone time zone, the photo overlaps the calendar entry by time alone.', 'The time fits your event if the phone’s time zone is right. The place is unconfirmed.'],
  ['The photo overlaps the calendar entry by time alone.', 'Taken during your event, but the location match is unconfirmed.'],
  ['No timed calendar entry overlaps the capture time in the assumed time zone.', 'Using your phone’s time zone, no calendar event fits the photo’s time.'],
  ['No timed calendar entry overlaps the capture time.', 'No calendar event fits the photo’s time.'],
  ['In the assumed time zone, the photo overlaps multiple calendar entries without a unique place match.', 'Using your phone’s time zone, the photo could fit several events. The place doesn’t settle it.'],
  ['The photo overlaps multiple calendar entries without a unique place match.', 'The photo could fit several events. The place doesn’t settle it.'],
  ['Both photos need a capture time with a known offset to bound a move.', 'Not enough evidence to say you moved: at least one photo is missing a time or time zone.'],
  ['The recorded times fall outside the 5–60 minute window for a possible move.', 'The photos need to be 5 to 60 minutes apart for the app to suggest a move.'],
  ['Another timed record falls between these photos.', 'Another record falls between the two photo times.'],
  ['A possible evidence conflict affects a supporting photo.', 'One of these photos may disagree with other evidence.'],
  ['Two distinct confirmed photo locations are needed to suggest a move.', 'The app needs two photos from different known places to suggest a move.'],
  ['The two observations provide too little support for a move during this outing.', 'These two photos give too little evidence to suggest a move during the event.'],
  ['The photos suggest a possible move between their two confirmed locations.', 'The photos suggest you moved between these places. This is a guess.'],
  ['Only one active photo supports this outing. A second observation is needed to bound a move.', 'Only one photo fits this event. The app needs another to suggest a move.'],
  ['There are no active photos linked to this outing to bound a move.', 'No photos fit this event, so the app has no evidence of a move.'],
  ['The two calendar entries overlap for 1 min.', 'These calendar events overlap for 1 minute.'],
  ['Tentative match', 'Maybe a match'],
  ['Assumed time zone', 'Time zone not recorded'],
  ['Assumed time zone for timeline alignment', 'Time zone not recorded'],
  ['Time zone offset unavailable', 'Time zone not recorded'],
  ['Selected time zone', 'Time zone you chose'],
  ['Place match', 'Place matches'],
  ['Possible duplicate', 'May be the same photo'],
  ['Time unavailable', 'Time not recorded'],
  ['Available to inspect and restore.', 'You can open this item and restore it.'],
]);

const reasonPatterns: readonly (readonly [RegExp, string])[] = [
  [/^Alignment uses the capture time and your selected offset, (UTC[^.]+)\.$/, 'The app uses the photo’s time and the time zone you chose ($1).'],
  [/^The photos suggest a possible move from (.+) to (.+) between their capture times\.$/, 'The photos suggest you moved from $1 to $2 between these two times. This is a guess.'],
  [/^The same camera recorded locations (.+?) m apart in (.+?) s\. After a .+$/, 'Photos from the same camera show places $1 metres apart, only $2 seconds apart.'],
  [/^The two calendar entries overlap for (.+) min\.$/, 'These calendar events overlap for $1 minutes.'],
  [/^The photo location is (.+) during a calendar entry scheduled at (.+)\. The timing uses an assumed time zone\.$/, 'The photo shows $1. Your calendar says $2. This comparison uses your phone’s time zone.'],
  [/^The photo location is (.+) during a calendar entry scheduled at (.+)\.$/, 'The photo shows $1 during an event scheduled at $2.'],
];

export function plainReason(reason: string) {
  const exact = reasons.get(reason);
  if (exact !== undefined) return exact;
  for (const [pattern, replacement] of reasonPatterns) {
    if (pattern.test(reason)) return reason.replace(pattern, replacement);
  }
  return reason;
}

export function photoTimeTitle(photo: PhotoRecord) {
  const time = /^(\d{2}):(\d{2})$/.exec(recordedClock(photo.capturedAt));
  if (!time) return 'Photo, time not recorded';
  const hour = Number(time[1]);
  return 'Photo, ' + (hour % 12 || 12) + ':' + time[2] + (hour < 12 ? ' am' : ' pm');
}

export function displayTitle(record: SourceRecord) {
  const isFilename = /\.(?:jpe?g|png|heic|webp)$/i.test(record.title) || /^\d{8}_/.test(record.title);
  return record.kind === 'photo' && isFilename ? photoTimeTitle(record) : record.title;
}

export function displayChange(line: string, records: readonly SourceRecord[]) {
  let copy = line.replace(/^(Added|Removed) Possible transition\b/, '$1 ' + displayLabel('Inferred'));
  const claim = /^(.+ · (?:High|Medium|Low) confidence\. )(.+?\.)( \(.*\))?$/.exec(copy);
  if (claim) copy = claim[1] + plainReason(claim[2]) + (claim[3] ?? '');

  // The existing change report embeds source titles in its text.
  for (const record of records) {
    const title = displayTitle(record);
    if (title !== record.title) copy = copy.replaceAll(record.title, () => title);
  }
  return copy;
}

