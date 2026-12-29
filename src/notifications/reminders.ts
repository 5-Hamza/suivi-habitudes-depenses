import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const DAILY_ID = 'suivi-daily-reminder';
const HABIT_PREFIX = 'suivi-habit-';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Demande l'autorisation d'afficher des notifications locales. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync('rappels', {
    name: 'Rappels',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** Planifie (ou annule) le rappel quotidien de saisie. */
export async function scheduleDailyReminder(
  enabled: boolean,
  hour: number,
  minute: number,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(DAILY_ID).catch(() => undefined);
  if (!enabled) {
    return;
  }
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return;
  }
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_ID,
    content: {
      title: 'Suivi du jour',
      body: 'Pensez à noter vos dépenses et à cocher vos habitudes.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: 'rappels',
    },
  });
}

/** Alerte locale lorsque le budget mensuel approche ou dépasse le seuil. */
export async function notifyBudgetAlert(ratio: number, threshold: number): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return;
  }
  await ensureAndroidChannel();
  const percent = Math.round(ratio * 100);
  const over = ratio >= 1;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: over ? 'Budget mensuel dépassé' : 'Alerte budget',
      body: over
        ? `Vous avez utilisé ${percent} % du budget de ce mois.`
        : `Vous avez atteint ${percent} % du budget (seuil ${Math.round(threshold * 100)} %).`,
    },
    trigger: null,
  });
}

export async function scheduleHabitReminder(
  habitId: string,
  name: string,
  hour: number | null,
  minute: number | null,
): Promise<void> {
  const identifier = `${HABIT_PREFIX}${habitId}`;
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  if (hour === null || minute === null) {
    return;
  }
  const granted = await ensureNotificationPermission();
  if (!granted) {
    return;
  }
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: 'Habitude',
      body: `C'est l'heure de : ${name}`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: 'rappels',
    },
  });
}
