// src/navigation/UserTabs.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import ComplejosScreen from '../isUser/screens/ComplejosScreen';

// Placeholders (los implementamos después)
function MapaPlaceholder() {
  return null; // luego metemos el mapa
}
function DisponibilidadPlaceholder() {
  return null; // luego metemos los inputs y la búsqueda
}

const Tab = createBottomTabNavigator();

export default function UserTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerTitleAlign: 'center' }}>
      <Tab.Screen name="Complejos" component={ComplejosScreen} />
      <Tab.Screen name="Mapa" component={MapaPlaceholder} />
      <Tab.Screen name="Disponibilidad" component={DisponibilidadPlaceholder} />
    </Tab.Navigator>
  );
}
