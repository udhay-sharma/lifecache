import { launchImageLibraryAsync } from 'expo-image-picker';

import { photoRecordFromPicker } from './photo-records';

export async function pickPhotos() {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    exif: true,
    quality: 1,
  });

  return result.canceled ? null : result.assets.map(photoRecordFromPicker);
}
