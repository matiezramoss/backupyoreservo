// // src/context/AuthProvider.js
// import React, { createContext, useContext, useEffect, useState } from 'react';
// import { onAuthStateChanged } from 'firebase/auth';
// import { auth } from '../services/firebase';
// import { getUserDoc } from '../services/auth';

// const AuthContext = createContext({ user: null, profile: null, initializing: true });

// export default function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [profile, setProfile] = useState(null);
//   const [initializing, setInitializing] = useState(true);

//   useEffect(() => {
//     const unsub = onAuthStateChanged(auth, async (u) => {
//       setUser(u);
//       if (u) {
//         try {
//           const doc = await getUserDoc(u.uid);
//           setProfile(doc || null);
//         } catch {
//           setProfile(null);
//         }
//       } else {
//         setProfile(null);
//       }
//       setInitializing(false);
//     });
//     return unsub;
//   }, []);

//   return (
//     <AuthContext.Provider value={{ user, profile, initializing }}>
//       {children}
//     </AuthContext.Provider>
//   );
// }

// export const useAuth = () => useContext(AuthContext);


import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getUserDoc } from '../services/auth';

const AuthContext = createContext({
  user: null,
  profile: null,
  initializing: true,        // true hasta que sepamos user + profile
});

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);     // terminó onAuthStateChanged
  const [profileReady, setProfileReady] = useState(true); // true si no hay user

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setProfile(null);

      // cuando no hay user, no hay perfil que cargar
      if (!u) {
        setProfileReady(true);
        setAuthReady(true);
        return;
      }

      // hay user: cargamos perfil y recién ahí marcamos listo
      setProfileReady(false);
      try {
        const doc = await getUserDoc(u.uid);
        setProfile(doc || { isAdmin: false });
      } finally {
        setProfileReady(true);
        setAuthReady(true);
      }
    });
    return unsub;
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
