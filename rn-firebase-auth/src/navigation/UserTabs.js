// // src/navigation/UserTabs.js
// import React from 'react';
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import ComplejosScreen from '../isUser/screens/ComplejosScreen';
// import MapaScreen from '../isUser/screens/MapaScreen';
// import DisponibilidadScreen from '../isUser/screens/DisponibilidadScreen';

// const Tab = createBottomTabNavigator();

// export default function UserTabs() {
//   return (
//     <Tab.Navigator screenOptions={{ headerTitleAlign: 'center' }}>
//       <Tab.Screen name="Complejos" component={ComplejosScreen} />
//       <Tab.Screen name="Mapa" component={MapaScreen} />
//       <Tab.Screen name="Disponibilidad" component={DisponibilidadScreen} />
//     </Tab.Navigator>
//   );
// }


// src/navigation/UserTabs.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons'; // 👈 importamos iconos
import ComplejosScreen from '../isUser/screens/ComplejosScreen';
import MapaScreen from '../isUser/screens/MapaScreen';
import DisponibilidadScreen from '../isUser/screens/DisponibilidadScreen';

const Tab = createBottomTabNavigator();

export default function UserTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleAlign: 'center',
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Complejos') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'Mapa') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'Disponibilidad') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF', // azul iOS
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Complejos" component={ComplejosScreen} />
      <Tab.Screen name="Mapa" component={MapaScreen} />
      <Tab.Screen name="Disponibilidad" component={DisponibilidadScreen} />
    </Tab.Navigator>
  );
}
