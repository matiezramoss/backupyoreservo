import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminHomeScreen from '../isAdmin/screens/AdminHomeScreen';
import AdminReservasListaScreen from '../isAdmin/screens/AdminReservasListaScreen';
import AdminReservasScreen from '../isAdmin/screens/AdminReservasScreen';
import AdminComplejoScreen from '../isAdmin/screens/AdminComplejoScreen';

const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
  return (
    <Stack.Navigator initialRouteName="AdminHome">
      <Stack.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{
          title: 'Panel admin',
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="AdminReservas"
        component={AdminReservasScreen}
        options={{ title: 'Reservas' }}
      />
      <Stack.Screen
        name="AdminReservasLista"
        component={AdminReservasListaScreen}
        options={{ title: 'Registro del día' }}
      />
      <Stack.Screen
        name="AdminComplejo"
        component={AdminComplejoScreen}
        options={{ title: 'Mi complejo' }}
      />
    </Stack.Navigator>
  );
}
