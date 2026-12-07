import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from 'expo-haptics';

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

export function success() {
  return play(() => notificationAsync(NotificationFeedbackType.Success));
}

export function warning() {
  return play(() => notificationAsync(NotificationFeedbackType.Warning));
}
