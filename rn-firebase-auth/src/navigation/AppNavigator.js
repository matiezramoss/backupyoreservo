
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import HomeScreen from '../screens/HomeScreen';

import AdminNavigator from '../isAdmin/AdminNavigator';
import UserStack from './UserStack';

const Root = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, profile, initializing } = useAuth();

  // ✅ Evita el “flash” hasta saber si es admin o no
  if (initializing) return null; // o un Splash propio

  // Sin sesión
  if (!user) {
    return (
      <Root.Navigator initialRouteName="Login">
        <Root.Screen name="Login" component={LoginScreen} options={{ headerTitle: 'Login' }} />
        <Root.Screen
          name="Register"
          component={RegisterScreen}
          options={{
            headerTitle: 'Register',
            headerBackVisible: false,
            headerLeft: () => null,
            gestureEnabled: false,
          }}
        />
        <Root.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
          options={{
            headerTitle: 'Recuperar contraseña',
            // acá sí dejamos el back por UX
          }}
        />
        <Root.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      </Root.Navigator>
    );
  }

  // Con sesión: ya tenemos profile (sin flicker)
  if (profile?.isAdmin) return <AdminNavigator />;

  return <UserStack />;
}
