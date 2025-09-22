import React from 'react';
import { View, Text } from 'react-native';

export default function AdminHomeScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '700' }}>Admin Home</Text>
      <Text>Acá vamos a gestionar complejos, canchas, horarios, etc.</Text>
    </View>
  );
}
