// src/navigation/AppNavigator.js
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
  if (initializing) return null;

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
            gestureEnabled: false,      // 👈 sin gesto back
          }}
        />
        <Root.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
          options={{
            headerTitle: 'Recuperar contraseña',
            headerBackVisible: false,
            headerLeft: () => null,
            gestureEnabled: false,      // 👈 opcional: también sin back
          }}
        />
        <Root.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
      </Root.Navigator>
    );
  }

  if (profile?.isAdmin) return <AdminNavigator />;
  return <UserStack />;
}
