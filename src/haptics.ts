// Haptics are used only for confirmation moments, never for navigation.
import {
  AndroidHaptics, impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType,
  performAndroidHapticsAsync, selectionAsync,
} from 'expo-haptics';
import { Platform } from 'react-native';

async function play(feedback: () => Promise<void>) {
  try {
    await feedback();
  } catch {
    // Haptic feedback is optional and must never interrupt the action.
  }
}

export function light() {
  return play(() => impactAsync(ImpactFeedbackStyle.Light));
}

export function selection() {
  return play(() => Platform.OS === 'android'
    ? performAndroidHapticsAsync(AndroidHaptics.Segment_Tick)
    : selectionAsync());
}

export function success() {
  return play(() => Platform.OS === 'android'
    ? performAndroidHapticsAsync(AndroidHaptics.Confirm)
    : notificationAsync(NotificationFeedbackType.Success));
}

export function warning() {
  return play(() => Platform.OS === 'android'
    ? performAndroidHapticsAsync(AndroidHaptics.Reject)
    : notificationAsync(NotificationFeedbackType.Warning));
}
