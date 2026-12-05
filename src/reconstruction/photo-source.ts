import { launchImageLibraryAsync } from 'expo-image-picker';
import type { PhotoRecord } from './records';
import type { Asset } from 'expo-media-library/legacy';

import { calendarDayBounds } from './calendar-records';
import { photoRecordFromAsset } from './photo-records';

export type LibraryPhoto = Pick<Asset, 'id' | 'filename' | 'uri' | 'width' | 'height'>;

type LibraryPage =
  | { status: 'ready'; assets: LibraryPhoto[]; next?: string }
  | { status: 'limited' }
  | { status: 'denied'; canAskAgain: boolean };

export async function pickPhotos() {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    exif: true,
    quality: 1,
  });

  return result.canceled ? null : result.assets.map((asset) => photoRecordFromAsset(asset));
}

export async function listLibraryPhotos(day?: Date, after?: string, requireFullAccess = true): Promise<LibraryPage> {
  const library = await import('expo-media-library/legacy');
  let permission = await library.getPermissionsAsync(false, ['photo']);
  if (!permission.granted && permission.accessPrivileges !== 'limited' && permission.canAskAgain) {
    permission = await library.requestPermissionsAsync(false, ['photo']);
  }
  if (permission.accessPrivileges === 'limited' && requireFullAccess) return { status: 'limited' };
  if (!permission.granted && permission.accessPrivileges !== 'limited') {
    return { status: 'denied', canAskAgain: permission.canAskAgain };
  }

  const bounds = day ? calendarDayBounds(day) : undefined;
  const result = await library.getAssetsAsync({
    mediaType: 'photo',
    first: 12,
    after,
    sortBy: bounds ? 'creationTime' : 'modificationTime',
    // The Android legacy query uses strict comparisons for both boundaries.
    ...(bounds ? { createdAfter: bounds.start - 1, createdBefore: bounds.end } : {}),
  });

  return {
    status: 'ready',
    assets: result.assets,
    next: result.hasNextPage ? result.endCursor : undefined,
  };
}

export async function readLibraryPhoto(asset: LibraryPhoto) {
  const library = await import('expo-media-library/legacy');
  const info = await library.getAssetInfoAsync(asset.id);

  return photoRecordFromAsset({
    assetId: asset.id,
    uri: asset.uri,
    fileName: asset.filename,
    width: asset.width,
    height: asset.height,
    exif: {
      ...info.exif,
      // Use the library's location read from the original file.
      GPSLatitude: info.location?.latitude,
      GPSLongitude: info.location?.longitude,
    },
  }, 'media-library');
}

export async function readPhotoSelection(items: readonly (LibraryPhoto | PhotoRecord)[], read = readLibraryPhoto) {
  const results = await Promise.allSettled(items.map(async (item) =>
    'kind' in item ? item : read(item),
  ));
  const photos = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
  return { photos, failed: results.length - photos.length };
}
