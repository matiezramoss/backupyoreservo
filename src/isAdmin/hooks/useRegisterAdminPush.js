// src/isAdmin/hooks/useRegisterAdminPush.js
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { auth, db } from '../../services/firebase';
import { doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';

async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export default function useRegisterAdminPush() {
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        await ensureAndroidChannel();

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted') return;

        // Obtener token Expo
        const tokenResp = await Notifications.getExpoPushTokenAsync();
        const expoPushToken = tokenResp?.data;
        if (!expoPushToken) return;

        const uid = auth.currentUser?.uid;
        if (!uid) return;

        // Guardar en users/{uid}.expoPushToken (merge)
        const ref = doc(db, 'users', uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, { expoPushToken }, { merge: true });
        } else {
          await updateDoc(ref, { expoPushToken });
        }
      } catch (e) {
        // silencioso
        console.warn('[push] register error', e?.message || e);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);
}
