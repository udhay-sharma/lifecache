import type { groupRecords } from './grouping';
import { alignPhotoTime } from './photo-time';
import type { SourceRecord } from './records';

type Confidence = 'High' | 'Medium' | 'Low';

export type ClaimConfidence = {
  level: Confidence;
  reason: string;
  sourceIds: readonly string[];
};

export function explainRecord(record: SourceRecord): ClaimConfidence {
  const sourceIds = [record.id];
  if (record.kind === 'calendar') {
    const start = Date.parse(record.start);
    const end = Date.parse(record.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return { level: 'Low', reason: 'The calendar entry has no usable time range.', sourceIds };
    }
    return {
      level: 'High',
      reason: record.allDay
        ? 'The calendar marks this as an all-day plan.'
        : 'The calendar records these times for the scheduled plan.',
      sourceIds,
    };
  }

  switch (alignPhotoTime(record).status) {
    case 'recorded':
      return { level: 'High', reason: 'The original photo metadata records the capture time and its time zone.', sourceIds };
    case 'corrected':
      return { level: 'Medium', reason: 'Alignment uses the capture time and your selected offset, UTC' + record.selectedOffset + '.', sourceIds };
    case 'assumed':
      return { level: 'Medium', reason: 'The photo records a capture time, and alignment uses the phone time zone because the photo has no offset.', sourceIds };
    case 'unavailable':
      return { level: 'Low', reason: 'The original photo has no usable capture time.', sourceIds };
  }
}

export function explainGrouping(result: ReturnType<typeof groupRecords>) {
  const claims = new Map<string, ClaimConfidence>();

  for (const { event, photos } of result.events) {
    for (const { photo, match } of photos) {
      const assumed = photo.time.status === 'assumed';
      const sourceIds = [photo.record.id, event.id];
      if (match === 'place') {
        claims.set(photo.record.id, {
          level: assumed ? 'Low' : 'Medium',
          reason: assumed
            ? 'The places match, and the photo overlaps the calendar entry using an assumed time zone.'
            : 'The photo falls within the scheduled time and matches the calendar venue.',
          sourceIds,
        });
      } else {
        claims.set(photo.record.id, {
          level: 'Low',
          reason: assumed
            ? 'Using the phone time zone, the photo overlaps the calendar entry by time alone.'
            : 'The photo overlaps the calendar entry by time alone.',
          sourceIds,
        });
      }
    }
  }

  for (const photo of result.unassigned) {
    claims.set(photo.record.id, {
      level: 'Low',
      reason: photo.time.status === 'assumed'
        ? 'No timed calendar entry overlaps the capture time in the assumed time zone.'
        : 'No timed calendar entry overlaps the capture time.',
      sourceIds: [photo.record.id],
    });
  }

  for (const { record, photo, candidates } of result.uncertain) {
    if (candidates.length === 0) continue;
    claims.set(record.id, {
      level: 'Low',
      reason: photo?.time.status === 'assumed'
        ? 'In the assumed time zone, the photo overlaps multiple calendar entries without a unique place match.'
        : 'The photo overlaps multiple calendar entries without a unique place match.',
      sourceIds: [record.id, ...candidates.map((candidate) => candidate.id)],
    });
  }

  return claims;
}
