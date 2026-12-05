import { resolveCalendarPlace, resolvePhotoPlace, type ConfirmedPlace } from './places';
import { alignPhotoTime } from './photo-time';
import type { CalendarRecord, PhotoRecord, SourceRecord } from './records';

const possibleDuplicateWindowMs = 2_000;

type AlignedPhoto = {
  record: PhotoRecord;
  time: ReturnType<typeof alignPhotoTime>;
  possibleDuplicateOf?: string;
};

type EventGroup = {
  event: CalendarRecord;
  photos: { photo: AlignedPhoto; match: 'place' | 'time-only' }[];
};

function uniqueRecords(records: readonly SourceRecord[]) {
  const stableIds = new Set<string>();
  const hashes = new Set<string>();
  return records.filter((record) => {
    const hasStableId = record.kind !== 'photo' || record.stableSourceId !== false;
    const key = record.kind + ':' + record.id;
    const hash = record.kind === 'photo' ? record.contentHash : undefined;
    const repeated = (hasStableId && stableIds.has(key)) || (hash && hashes.has(hash));
    if (hasStableId) stableIds.add(key);
    if (hash) hashes.add(hash);
    return !repeated;
  });
}

function possibleDuplicate(photo: AlignedPhoto, previous: AlignedPhoto) {
  const { record, time } = photo;
  const other = previous.record;
  return record.stableSourceId === false && other.stableSourceId === false
    && !record.contentHash && !other.contentHash
    && time.milliseconds !== undefined && previous.time.milliseconds !== undefined
    && time.milliseconds - previous.time.milliseconds <= possibleDuplicateWindowMs
    && !!record.width && !!record.height && !!record.fileSize
    && record.width === other.width && record.height === other.height
    && record.fileSize === other.fileSize;
}

export function groupRecords(records: readonly SourceRecord[], places: readonly ConfirmedPlace[] = []) {
  const photos: AlignedPhoto[] = [];
  const allDay: CalendarRecord[] = [];
  const uncertain: {
    record: SourceRecord;
    photo?: AlignedPhoto;
    reason: 'missing-time' | 'overlapping-events';
    candidates: CalendarRecord[];
  }[] = [];
  const unassigned: AlignedPhoto[] = [];
  const windows: { group: EventGroup; start: number; end: number; placeId?: string }[] = [];

  const unique = uniqueRecords(records);
  for (const record of unique) {
    if (record.kind === 'photo') {
      photos.push({ record, time: alignPhotoTime(record) });
    } else if (record.allDay) {
      allDay.push(record);
    } else {
      const start = Date.parse(record.start);
      const end = Date.parse(record.end);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        uncertain.push({ record, reason: 'missing-time', candidates: [] });
        continue;
      }
      windows.push({
        group: { event: record, photos: [] },
        start,
        end,
        placeId: record.placeId ?? resolveCalendarPlace(record.venue, places)?.id,
      });
    }
  }

  windows.sort((a, b) => a.start - b.start);
  photos.sort((a, b) => (a.time.milliseconds ?? Infinity) - (b.time.milliseconds ?? Infinity));

  for (const [index, photo] of photos.entries()) {
    const time = photo.time.milliseconds;
    if (time === undefined) {
      uncertain.push({ record: photo.record, photo, reason: 'missing-time', candidates: [] });
      continue;
    }

    if (photo.record.stableSourceId === false && !photo.record.contentHash) {
      for (let earlier = index - 1; earlier >= 0; earlier--) {
        const previous = photos[earlier];
        if (time - (previous.time.milliseconds ?? -Infinity) > possibleDuplicateWindowMs) break;
        if (possibleDuplicate(photo, previous)) {
          photo.possibleDuplicateOf = previous.record.id;
          break;
        }
      }
    }

    const placeId = photo.record.placeId ?? resolvePhotoPlace(photo.record, places)?.id;
    const candidates = windows.filter(({ start, end }) => start <= time && time < end);
    const placesThatMatch = placeId ? candidates.filter((candidate) => candidate.placeId === placeId) : [];

    if (placesThatMatch.length === 1) {
      placesThatMatch[0].group.photos.push({ photo, match: 'place' });
    } else if (candidates.length === 1) {
      candidates[0].group.photos.push({ photo, match: 'time-only' });
    } else if (candidates.length === 0) {
      unassigned.push(photo);
    } else {
      uncertain.push({
        record: photo.record,
        photo,
        reason: 'overlapping-events',
        candidates: candidates.map(({ group }) => group.event),
      });
    }
  }

  return { duplicateCount: records.length - unique.length, events: windows.map(({ group }) => group), allDay, uncertain, unassigned };
}
