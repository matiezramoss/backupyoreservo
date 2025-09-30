// src/navigation/AppNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';

// Auth / público
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import HomeScreen from '../screens/HomeScreen';

// App (isAdmin / isUser)
import AdminNavigator from '../isAdmin/AdminNavigator';
import UserStack from './UserStack';

const Root = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, profile, initializing } = useAuth();

  // ⏳ Evita "flash" mientras carga el perfil/estado
  if (initializing) return null; // si tenés Splash, podés ponerlo acá

  // 🚪 Sin sesión → stack de auth
  if (!user) {
    return (
      <Root.Navigator initialRouteName="Login">
        <Root.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerTitle: 'Login' }}
        />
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
          }}
        />
        {/* Si necesitás mostrar Home sin sesión, lo dejamos acá */}
        <Root.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
      </Root.Navigator>
    );
  }

  // 🔐 Con sesión
  // Tu definición: isAdmin === true y adminOf[0] con el ID del complejo.
  // Ojo: las screens del Admin resuelven el complexId internamente si no viene por params,
  // así que aunque el perfil aún no tenga adminOf cargado en memoria, no se rompe nada.
  if (profile?.isAdmin === true) {
    return (
      <AdminNavigator />
    );
  }

  // 👤 Usuario final
  return <UserStack />;
}
