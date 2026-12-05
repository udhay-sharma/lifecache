import type { PhotoRecord } from './records';

type PhotoTime =
  | { status: 'recorded' | 'assumed' | 'corrected'; milliseconds: number; zone: string }
  | { status: 'unavailable'; milliseconds?: undefined; zone?: undefined };

export function alignPhotoTime(photo: PhotoRecord): PhotoTime {
  if (!photo.capturedAt) return { status: 'unavailable' };

  const inlineOffset = photo.capturedAt.match(/(?:Z|[+-]\d{2}:\d{2})$/i)?.[0];
  const offset = inlineOffset ?? photo.sourceOffset;
  const timestamp = inlineOffset ? photo.capturedAt : photo.capturedAt + (offset ?? photo.selectedOffset ?? '');
  const milliseconds = Date.parse(timestamp);
  if (!Number.isFinite(milliseconds)) return { status: 'unavailable' };

  return offset
    ? { status: 'recorded', milliseconds, zone: offset }
    : photo.selectedOffset ? { status: 'corrected', milliseconds, zone: photo.selectedOffset }
    : { status: 'assumed', milliseconds, zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
}
