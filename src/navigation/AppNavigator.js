import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import UserTabs from '../isUser/UserTabs';
import AdminNavigator from '../isAdmin/AdminNavigator';
import { getUserDoc } from '../services/auth';
import { View, ActivityIndicator } from 'react-native';

const Stack = createNativeStackNavigator();

function RoleRouter() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (user) {
        const doc = await getUserDoc(user.uid);
        if (alive) {
          setProfile(doc || { isAdmin: false }); // default si no hay doc
          setLoadingProfile(false);
        }
      }
    })();
    return () => { alive = false; };
  }, [user]);

  if (loadingProfile) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return profile?.isAdmin ? <AdminNavigator /> : <UserTabs />;
}

export default function AppNavigator() {
  const { user, initializing } = useAuth();

  if (initializing) return null;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <Stack.Screen name="RoleRouter" component={RoleRouter} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: true, title: 'Ingresar' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: true, title: 'Crear cuenta' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
