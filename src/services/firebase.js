// src/firebase.js
import { Platform } from 'react-native';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';

// ⚠️ PEGA AQUÍ TU CONFIG EXACTA (apiKey, authDomain, projectId, etc.)
// src/firebase.js
const firebaseConfig = {
  apiKey: "AIzaSyCS5FkvIypaBEaHb1IK-tDHB-abh7jR9fk",
  authDomain: "futbol-16233.firebaseapp.com",
  projectId: "futbol-16233",
  storageBucket: "futbol-16233.appspot.com",
  messagingSenderId: "125843123755",
  appId: "1:125843123755:web:f134ae323dda35dfbec46",
  // measurementId: "G-XXXXXXX" // si te aparece, podés dejarlo o quitarlo
};


// sanity check opcional (verás esto en la terminal de Expo)
console.log('FB config:', firebaseConfig.projectId, firebaseConfig.apiKey ? 'API OK' : 'API MISSING');

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

let auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    auth = getAuth(app);
  }
}

const db = getFirestore(app);
export { app, auth, db };
