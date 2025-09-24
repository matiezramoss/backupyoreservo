// src/navigation/AppNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import UserStack from './UserStack';

const Root = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, initializing } = useAuth();
  if (initializing) return null; // opcional: splash

  // 👇 NO logueado: arrancamos en Login por defecto
  if (!user) {
    return (
      <Root.Navigator initialRouteName="Login">
        <Root.Screen name="Login" component={LoginScreen} />
        <Root.Screen name="Register" component={RegisterScreen} />
        <Root.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
      </Root.Navigator>
    );
  }

  // Logueado: tabs + resto
  return <UserStack />;
}
