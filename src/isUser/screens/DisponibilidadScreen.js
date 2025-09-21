import React from 'react';
import { View, Text } from 'react-native';

export default function DisponibilidadScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '700' }}>Disponibilidad</Text>
      <Text>Acá listamos horarios disponibles y reservas.</Text>
    </View>
  );
}
