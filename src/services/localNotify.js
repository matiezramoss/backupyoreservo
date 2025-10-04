// src/services/localNotify.js
import * as Notifications from 'expo-notifications';

// Config mínima (segura para iOS/Android)
// No molesta si ya configuraste otra en otra parte.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Programa una notificación local para recordar una reserva.
 * @param {{title:string, body:string, when: Date}} opts
 * @returns {Promise<string|null>} notificationId o null si no pudo programar
 */
export async function scheduleReservationReminder({ title, body, when }) {
  try {
    // permisos (idempotente)
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      if (req.status !== 'granted') return null;
    }

    // si la fecha ya pasó, no programamos (evita errores)
    const fireDate = when instanceof Date ? when : new Date(when);
    if (!Number.isFinite(fireDate?.getTime()) || fireDate <= new Date()) {
      return null;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'Recordatorio de reserva',
        body: body || '¡Tu turno se acerca!',
        data: { type: 'reserva' },
      },
      trigger: fireDate,
    });

    return id;
  } catch {
    return null;
  }
}
