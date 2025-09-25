import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { db } from '../services/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

const AuthContext = createContext({
  user: null,
  profile: null,
  initializing: true, // true hasta que sepamos user + profile
});

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  // banderas para componer "initializing" como tenías
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(true); // true si no hay user

  useEffect(() => {
    let unsubUserDoc = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setProfile(null);

      if (!u) {
        // no hay sesión
        if (unsubUserDoc) { unsubUserDoc(); unsubUserDoc = null; }
        setProfileReady(true);
        setAuthReady(true);
        return;
      }

      // hay sesión: escuchamos el doc del usuario EN VIVO
      setProfileReady(false);
      const ref = doc(db, 'users', u.uid);
      unsubUserDoc = onSnapshot(
        ref,
        (snap) => {
          setProfile(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid });
          setProfileReady(true);
          setAuthReady(true);
        },
        () => {
          // si falla la lectura, marcamos listo igual para no bloquear la app
          setProfile({ uid: u.uid });
          setProfileReady(true);
          setAuthReady(true);
        }
      );
    });

    return () => {
      if (unsubUserDoc) unsubUserDoc();
      unsubAuth();
    };
  }, []);

  // initializing = mientras no sabemos (user) o (profile si hay user)
  const initializing = useMemo(() => !authReady || !profileReady, [authReady, profileReady]);

  const value = useMemo(
    () => ({ user, profile, initializing }),
    [user, profile, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
