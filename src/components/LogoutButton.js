import React from 'react';
import { Alert, TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from '../services/auth';

export default function LogoutButton() {
  const onPress = () => {
    Alert.alert('Cerrar sesión', '¿Seguro que querés salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <TouchableOpacity onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 }}>
      <Ionicons name="log-out-outline" size={20} />
      <Text style={{ marginLeft: 6 }}>Salir</Text>
    </TouchableOpacity>
  );
}
