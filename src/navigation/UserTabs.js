// src/navigation/UserTabs.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HamburgerMenu from '../isUser/components/HamburgerMenu';
import ComplejosScreen from '../isUser/screens/ComplejosScreen';
import DisponibilidadScreen from '../isUser/screens/DisponibilidadScreen';
import MapaScreen from '../isUser/screens/MapaScreen';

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
        tabBarInactiveTintColor: '#183556',
      })}
    >
      <Tab.Screen name="Complejos" component={ComplejosScreen} />
      <Tab.Screen name="Mapa" component={MapaScreen} />
      <Tab.Screen name="Disponibilidad" component={DisponibilidadScreen} />
    </Tab.Navigator>
  );
}
