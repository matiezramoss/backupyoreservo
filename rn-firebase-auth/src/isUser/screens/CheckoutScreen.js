// src/isUser/screens/CheckoutScreen.js
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';

export default function CheckoutScreen({ route, navigation }) {
  const { complejoId, name, address, fecha, hora, tipo } = route.params || {};

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Checkout (MercadoPago pronto)</Text>
      <Text style={styles.line}>• {name}</Text>
      {!!address && <Text style={styles.line}>• {address}</Text>}
      <Text style={styles.line}>• Cancha: {tipo}</Text>
      <Text style={styles.line}>• Fecha: {fecha}</Text>
      <Text style={styles.line}>• Hora: {hora} hs</Text>

      <Text
        onPress={() => Alert.alert('MP', 'Acá va la pasarela de pago.')}
        style={styles.payBtn}
      >
        Continuar al pago
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  line: { marginBottom: 6, color: '#333' },
  payBtn: {
    marginTop: 20,
    backgroundColor: '#0a7',
    color: '#fff',
    textAlign: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    fontWeight: '800',
  },
});
