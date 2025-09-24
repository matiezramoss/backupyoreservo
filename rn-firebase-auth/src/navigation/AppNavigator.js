// src/navigation/AppNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthProvider';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import HomeScreen from '../screens/HomeScreen';

import AdminNavigator from '../isAdmin/AdminNavigator';
import UserStack from './UserStack';

const Root = createNativeStackNavigator();

function BackToLoginLeft() {
  const navigation = useNavigation();
  return (
    <TouchableOpacity
      onPress={() => navigation.replace('Login')}
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Ionicons name="chevron-back" size={22} color="#111" />
      <Text style={{ fontWeight: '600', color: '#111' }}>Login</Text>
    </TouchableOpacity>
  );
}

export default function AppNavigator() {
  const { user, profile, initializing } = useAuth();
  if (initializing) return null;

  // No logueado
  if (!user) {
    return (
      <Root.Navigator initialRouteName="Login" screenOptions={{ headerTitleAlign: 'center' }}>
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
            gestureEnabled: false, // sin gesto back aquí
          }}
        />
        <Root.Screen
          name="ResetPassword"
          component={ResetPasswordScreen}
          options={{
            headerTitle: 'Recuperar contraseña',
            // 👉 flecha + texto “Login”; usamos replace para evitar GO_BACK not handled
            headerLeft: () => <BackToLoginLeft />,
            headerBackVisible: false,
            gestureEnabled: true,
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

  // Admin
  if (profile?.isAdmin) return <AdminNavigator />;

  // Usuario final
  return <UserStack />;
}
