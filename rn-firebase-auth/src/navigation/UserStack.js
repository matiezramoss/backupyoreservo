// src/navigation/UserStack.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import UserTabs from './UserTabs';
import CheckoutScreen from '../isUser/screens/CheckoutScreen';
import TorneosScreen from '../isUser/screens/TorneosScreen';
import ComplejoDetalleScreen from '../isUser/screens/ComplejoDetalleScreen';
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen'; // 👈 agregado

// 👇 Asegurate que este path coincida con tu archivo real
import OwnerPanelScreen from '../isOwner/OwnerPanelScreen';

const Stack = createNativeStackNavigator();

export default function UserStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="UserTabs"
        component={UserTabs}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          title: 'Confirmar reserva',
          headerTitleAlign: 'center',
        }}
      />

      <Stack.Screen
        name="Torneos"
        component={TorneosScreen}
        options={{ title: 'Torneos y noticias' }}
      />

      <Stack.Screen
        name="ComplejoDetalle"
        component={ComplejoDetalleScreen}
        options={{ title: 'Complejo' }}
      />
<<<<<<< HEAD
      {/* 👇 NUEVA screen para el panel del owner */}
=======

      {/* 👇 Nueva ruta disponible para el botón del menú */}
>>>>>>> ec0380a (creo que isowner implementado ok)
      <Stack.Screen
        name="OwnerPanel"
        component={OwnerPanelScreen}
        options={{ title: 'Owner Panel' }}
      />
    </Stack.Navigator>
  );
}
