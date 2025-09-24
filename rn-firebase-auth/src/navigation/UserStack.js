// src/navigation/UserStack.js
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from '../services/auth';
import UserTabs from './UserTabs';
import CheckoutScreen from '../isUser/screens/CheckoutScreen';

const Stack = createNativeStackNavigator();

function LogoutBtn() {
  return (
    <TouchableOpacity onPress={signOut} style={{ paddingHorizontal: 12 }}>
      <Ionicons name="exit-outline" size={22} color="#111" />
    </TouchableOpacity>
  );
}

export default function UserStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Tabs"
        component={UserTabs}
        options={{ headerShown: false }}  // el header (con Salir) lo pone UserTabs
      />
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          title: 'Confirmar reserva',
          headerTitleAlign: 'center',
          headerRight: () => <LogoutBtn />,
        }}
      />
    </Stack.Navigator>
  );
}
