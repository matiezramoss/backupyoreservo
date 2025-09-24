// src/screens/HomeScreen.js
import React from 'react';
import { View, Text } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';

export default function HomeScreen({ navigation }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', marginBottom: 6 }}>¡Hola!</Text>
      <Text style={{ color: '#666', textAlign: 'center', marginBottom: 16 }}>
        Iniciá sesión o registrate para reservar canchas.
      </Text>

      <PrimaryButton title="Iniciar sesión" onPress={() => navigation.navigate('Login')} />
      <View style={{ height: 8 }} />
      <PrimaryButton title="Crear cuenta" onPress={() => navigation.navigate('Register')} />
    </View>
  );
}
