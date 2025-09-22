import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { useAuth } from '../context/AuthProvider';
import { signOut, getUserDoc } from '../services/auth';

export default function HomeScreen() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      if (user) {
        const doc = await getUserDoc(user.uid);
        if (isMounted) setProfile(doc);
      }
    })();
    return () => { isMounted = false; };
  }, [user]);

  const displayName = user?.displayName || profile?.displayName || 'usuario';
  const roleLabel = profile?.isAdmin ? 'Administrador' : 'Usuario';

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8 }}>
        ¡Hola {displayName}!
      </Text>
      <Text style={{ marginBottom: 4 }}>Email: {user?.email}</Text>
      <Text style={{ marginBottom: 24 }}>Rol: {roleLabel}</Text>
      <PrimaryButton title="Cerrar sesión" onPress={signOut} />
    </View>
  );
}
