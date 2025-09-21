import React from 'react';
import { View, Text } from 'react-native';

export default function ComplejosScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '700' }}>Listado de Complejos</Text>
      <Text>Acá vamos a renderizar los complejos disponibles.</Text>
    </View>
  );
}
