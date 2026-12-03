import { photoRecordFromPicker } from '../photo-records';

const asset = {
  uri: 'file:///photo.jpg',
  assetId: 'gallery-photo',
  fileName: 'Photo.jpg',
  fileSize: 24000,
  width: 1200,
  height: 800,
};

test('preserves original capture metadata and signed GPS separately from the photo clock', () => {
  const photo = photoRecordFromPicker({
    ...asset,
    exif: {
      DateTimeOriginal: '2026:12:03 09:30:42',
      OffsetTimeOriginal: '+0530',
      GPSLatitude: -12.5,
      GPSLongitude: -77.5,
    },
  });

  expect(photo).toMatchObject({
    id: 'photo:asset:gallery-photo',
    capturedAt: '2026-12-03T09:30:42',
    captureTimeRaw: '2026:12:03 09:30:42',
    sourceOffset: '+05:30',
    coordinates: { latitude: -12.5, longitude: -77.5 },
    fileSize: 24000,
    width: 1200,
    height: 800,
    image: { uri: asset.uri },
  });
});

test('keeps a photo without EXIF or a stable asset ID available to review', () => {
  const photo = photoRecordFromPicker({ ...asset, assetId: null, exif: null });

  expect(photo.id).toBe('photo:uri:' + asset.uri);
  expect(photo.image).toEqual({ uri: asset.uri });
  expect(photo.capturedAt).toBeUndefined();
  expect(photo.sourceOffset).toBeUndefined();
  expect(photo.coordinates).toBeUndefined();
});

test('retains capture time without inferring an offset or filling in incomplete GPS', () => {
  const photo = photoRecordFromPicker({
    ...asset,
    exif: { DateTimeOriginal: '2026:12:03 12:15:00', OffsetTime: '+05:30', GPSLatitude: 0 },
  });

  expect(photo.capturedAt).toBe('2026-12-03T12:15:00');
  expect(photo.sourceOffset).toBeUndefined();
  expect(photo.coordinates).toBeUndefined();
});

test('preserves zero-pair picker output without assigning a location or an invalid clock', () => {
  const photo = photoRecordFromPicker({
    ...asset,
    exif: { DateTimeOriginal: '2026:02:30 09:30:42', GPSLatitude: 0, GPSLongitude: 0 },
  });

  expect(photo.captureTimeRaw).toBe('2026:02:30 09:30:42');
  expect(photo.capturedAt).toBeUndefined();
  expect(photo.rawCoordinates).toEqual({ latitude: 0, longitude: 0 });
  expect(photo.coordinates).toBeUndefined();
});

test.each([[0, 77.5], [-12.5, 0]])('accepts a single zero coordinate (%s, %s)', (latitude, longitude) => {
  const photo = photoRecordFromPicker({ ...asset, exif: { GPSLatitude: latitude, GPSLongitude: longitude } });
  expect(photo.coordinates).toEqual({ latitude, longitude });
});
