// src/isAdmin/AdminNavigator.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminHomeScreen from './screens/AdminHomeScreen';
import AdminComplejoScreen from './screens/AdminComplejoScreen';
import AdminReservasScreen from './screens/AdminReservasScreen';
import AdminMenu from './components/AdminMenu'; // menú en el header

const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerRight: () => <AdminMenu />, // botón menú en todos los screens admin
      }}
    >
      <Stack.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{ title: 'Panel admin' }}
      />
      <Stack.Screen
        name="AdminComplejo"
        component={AdminComplejoScreen}
        options={{ title: 'Mi complejo' }}
      />
      <Stack.Screen
        name="AdminReservas"
        component={AdminReservasScreen}
        options={{ title: 'Reservas' }}
      />
    </Stack.Navigator>
  );
}
