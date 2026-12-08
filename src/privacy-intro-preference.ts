import { Platform } from 'react-native';

const seenKey = 'lifecache-privacy-intro-seen';

async function localMarker() {
  const { File, Paths } = await import('expo-file-system');
  return new File(Paths.document, seenKey);
}

export async function hasSeenPrivacyIntro() {
  if (Platform.OS === 'web') return globalThis.localStorage.getItem(seenKey) === '1';
  return (await localMarker()).exists;
}

export async function markPrivacyIntroSeen() {
  if (Platform.OS === 'web') {
    globalThis.localStorage.setItem(seenKey, '1');
    return;
  }
  const marker = await localMarker();
  if (!marker.exists) marker.create();
}
