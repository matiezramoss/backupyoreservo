// src/isAdmin/hooks/useRegisterAdminPush.js
import * as Notifications from 'expo-notifications';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { auth, db } from '../../services/firebase';

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF231F7C',
    sound: true,
  });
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

        // Necesita dev build / build real (no Expo Go)
        const tokenResponse = await Notifications.getExpoPushTokenAsync();
        const expoPushToken = tokenResponse.data;

        const u = auth.currentUser;
        if (!u || !expoPushToken) return;

        const ref = doc(db, 'users', u.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, { pushToken: expoPushToken, updatedAt: Date.now() }, { merge: true });
        } else {
          const prev = snap.data()?.pushToken;
          if (prev !== expoPushToken) {
            await updateDoc(ref, { pushToken: expoPushToken, updatedAt: Date.now() });
          }
        }
      } catch {
        // Silencio: no romper la UI
      }
    })();

    return () => { alive = false; };
  }, []);
}
