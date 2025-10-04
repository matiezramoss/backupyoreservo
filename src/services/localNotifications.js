// src/services/localNotifications.js
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export async function scheduleReservationReminder({ title, body, when }) {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
      });
    }
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: when, // Date exacta
    });
  } catch {
    return null;
  }
}

export function computeReminderDate(fechaYYYYMMDD, horaHHmm, minutesBefore = 120) {
  const [y, m, d] = String(fechaYYYYMMDD).split('-').map(Number);
  const [hh, mm] = String(horaHHmm).split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
  dt.setMinutes(dt.getMinutes() - minutesBefore);
  return dt;
}
