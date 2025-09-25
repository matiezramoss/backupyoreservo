// src/navigation/UserTabs.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import ComplejosScreen from '../isUser/screens/ComplejosScreen';
import MapaScreen from '../isUser/screens/MapaScreen';
import DisponibilidadScreen from '../isUser/screens/DisponibilidadScreen';
import HamburgerMenu from '../isUser/components/HamburgerMenu';

const Tab = createBottomTabNavigator();

export default function UserTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerRight: () => <HamburgerMenu />,
        tabBarIcon: ({ color, size }) => {
          const icon =
            {
              Complejos: 'business-outline',
              Mapa: 'map-outline',
              Disponibilidad: 'calendar-outline',
            }[route.name] || 'ellipse-outline';
          return <Ionicons name={icon} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#0a7',
        tabBarInactiveTintColor: '#8e8e93',
      })}
    >
      <Tab.Screen name="Complejos" component={ComplejosScreen} />
      <Tab.Screen name="Mapa" component={MapaScreen} />
      <Tab.Screen name="Disponibilidad" component={DisponibilidadScreen} />
    </Tab.Navigator>
  );
}
