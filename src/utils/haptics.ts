import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Retour haptique : ignoré silencieusement si le matériel ne le permet pas. */
async function run(task: () => Promise<void>): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await task();
  } catch {
    // Certains appareils (simulateur, mode économie) n'émettent pas de vibration.
  }
}

export function hapticSelect(): Promise<void> {
  return run(() => Haptics.selectionAsync());
}

export function hapticSuccess(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function hapticWarning(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}

export function hapticError(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}

export function hapticLight(): Promise<void> {
  return run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}
