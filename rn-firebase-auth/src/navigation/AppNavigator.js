// src/navigation/AppNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthProvider';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import AdminNavigator from '../isAdmin/AdminNavigator';
import UserStack from './UserStack'; // <- ESTE

const Root = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, profile } = useAuth(); // asumiendo que acá sabés si es admin

  // no logueado
  if (!user) {
    return (
      <Root.Navigator>
        <Root.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
        <Root.Screen name="Login" component={LoginScreen} />
        <Root.Screen name="Register" component={RegisterScreen} />
      </Root.Navigator>
    );
  }

  // admin
  if (profile?.isAdmin) {
    return <AdminNavigator />;
  }

  // usuario final
  return <UserStack />;
}
