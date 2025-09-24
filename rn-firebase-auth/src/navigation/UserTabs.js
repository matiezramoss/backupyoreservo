// src/navigation/UserTabs.js
import React, { useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity, Text, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut } from '../services/auth';

import ComplejosScreen from '../isUser/screens/ComplejosScreen';
import MapaScreen from '../isUser/screens/MapaScreen';
import DisponibilidadScreen from '../isUser/screens/DisponibilidadScreen';

const Tab = createBottomTabNavigator();

function HeaderRightLogout() {
  const onLogout = async () => {
    try {
      await signOut();
    } catch (e) {
      Alert.alert('Error', e?.message ?? 'No se pudo cerrar sesión.');
    }
  };

  return (
    <TouchableOpacity
      onPress={onLogout}
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Ionicons name="log-out-outline" size={22} color="#111" />
      <Text style={{ marginLeft: 6, fontWeight: '600' }}>Salir</Text>
    </TouchableOpacity>
  );
}

export default function UserTabs() {
  // 🔔 Mostrar “Usuario creado” una sola vez
  useEffect(() => {
    (async () => {
      try {
        const flag = await AsyncStorage.getItem('WELCOME_JUST_SIGNED_UP');
        if (flag === '1') {
          await AsyncStorage.removeItem('WELCOME_JUST_SIGNED_UP');
          Alert.alert('Usuario creado', '¡Tu cuenta fue creada con éxito!');
        }
      } catch {}
    })();
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleAlign: 'center',
        headerRight: () => <HeaderRightLogout />,
        tabBarIcon: ({ color, size }) => {
          const icon = {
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
