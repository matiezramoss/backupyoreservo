// src/notifications/registerPushToken.js
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';

export async function registerPushTokenIfNeeded() {
  try {
    if (!auth.currentUser) return;

    // iOS: pedir permisos
    if (Platform.OS !== 'web') {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') return;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync();
    if (!token) return;

    const uid = auth.currentUser.uid;
    await setDoc(
      doc(db, 'users', uid),
      { expoPushToken: token },
      { merge: true }
    );
  } catch (e) {
    // silencioso para no molestar
    console.log('[push] register error:', String(e?.message || e));
  }
}
