import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import LogoutButton from '../components/LogoutButton';
import ComplejosScreen from './screens/ComplejosScreen';
import MapaScreen from './screens/MapaScreen';
import DisponibilidadScreen from './screens/DisponibilidadScreen';

const Tab = createBottomTabNavigator();

export default function UserTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleAlign: 'center',
        headerRight: () => <LogoutButton />,
        tabBarLabelStyle: { fontSize: 12 },
        tabBarIcon: ({ focused, size }) => {
          const s = size ?? 20;
          let name = null;
          if (route.name === 'Complejos') {
            name = focused ? 'business' : 'business-outline';
          } else if (route.name === 'Mapa') {
            name = focused ? 'map' : 'map-outline';
          } else if (route.name === 'Disponibilidad') {
            name = focused ? 'calendar' : 'calendar-outline';
          }
          return <Ionicons name={name} size={s} />;
        },
      })}
    >
      <Tab.Screen name="Complejos" component={ComplejosScreen} />
      <Tab.Screen name="Mapa" component={MapaScreen} />
      <Tab.Screen name="Disponibilidad" component={DisponibilidadScreen} />
    </Tab.Navigator>
  );
}
