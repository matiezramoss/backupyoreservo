import React from 'react';
import { View, Text } from 'react-native';

export default function MapaScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '700' }}>Mapa</Text>
      <Text>Acá va el mapa con markers de complejos.</Text>
    </View>
  );
}
