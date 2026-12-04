import type { ImagePickerAsset } from 'expo-image-picker';

import type { PhotoRecord } from './records';

type PhotoAsset = Pick<ImagePickerAsset, 'uri' | 'assetId' | 'fileName' | 'fileSize' | 'width' | 'height'> & {
  exif?: Record<string, unknown> | null;
};

function captureOffset(value: string | undefined) {
  if (value === 'Z') return '+00:00';
  const match = /^([+-](?:[01]\d|2[0-3])):?(\d{2})$/.exec(value?.trim() ?? '');
  if (match && Number(match[2]) < 60) return match[1] + ':' + match[2];
}

export function photoRecordFromAsset(asset: PhotoAsset, source: 'photo-picker' | 'media-library' = 'photo-picker'): PhotoRecord {
  const { DateTimeOriginal, OffsetTimeOriginal, GPSLatitude, GPSLongitude } = asset.exif ?? {};
  const captureTimeRaw = typeof DateTimeOriginal === 'string' ? DateTimeOriginal : undefined;
  const match = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:?\d{2})?$/
    .exec(captureTimeRaw?.trim() ?? '');
  const clock = match ? match[1] + '-' + match[2] + '-' + match[3] + 'T' + match[4] : undefined;
  const instant = clock ? new Date(clock + 'Z') : undefined;
  // Validate the clock without assigning UTC to the photo.
  const capturedAt = instant && !Number.isNaN(instant.getTime()) && instant.toISOString().startsWith(clock + '.')
    ? clock
    : undefined;
  const sourceOffset = captureOffset(typeof OffsetTimeOriginal === 'string' ? OffsetTimeOriginal : undefined)
    ?? captureOffset(match?.[5]);

  // The picker can return 0,0 when it cannot decode the original GPS tags.
  const rawCoordinates = typeof GPSLatitude === 'number' && Math.abs(GPSLatitude) <= 90
    && typeof GPSLongitude === 'number' && Math.abs(GPSLongitude) <= 180
    ? { latitude: GPSLatitude, longitude: GPSLongitude }
    : undefined;

  const coordinates = rawCoordinates && (rawCoordinates.latitude !== 0 || rawCoordinates.longitude !== 0)
    ? rawCoordinates
    : undefined;
  const sourceRef = asset.assetId ?? asset.uri;
  const serial = asset.exif?.BodySerialNumber;
  const deviceId = typeof serial === 'string' && serial.trim() && !/^(?:0+|unknown|n\/a|none)$/i.test(serial.trim())
    ? JSON.stringify([asset.exif?.Make ?? '', asset.exif?.Model ?? '', serial.trim()])
    : undefined;

  return {
    kind: 'photo',
    id: source === 'media-library'
      ? 'photo:library:' + sourceRef
      : asset.assetId ? 'photo:asset:' + asset.assetId : 'photo:uri:' + asset.uri,
    sourceRef,
    deviceId,
    stableSourceId: Boolean(asset.assetId),
    title: asset.fileName?.trim() || 'Photo',
    capturedAt,
    captureTimeRaw,
    sourceOffset,
    rawCoordinates,
    coordinates,
    image: { uri: asset.uri },
    width: asset.width,
    height: asset.height,
    fileSize: asset.fileSize,
  };
}
