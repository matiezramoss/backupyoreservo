// src/isUser/screens/CheckoutScreen.js
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';

function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  return `${d}/${m}/${y}`;
}
const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');

export default function CheckoutScreen({ route }) {
  const { name, address, fecha, hora, tipo, price } = route.params || {};
  const priceLabel = toPrice(price);

  return (
    <View style={styles.wrap}>
      {/* fila nombre + precio */}
      <View style={styles.row}>
        <Text style={styles.title}>{name || 'Sin nombre'}</Text>
        {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
      </View>

      {!!address && <Text style={styles.addr}>{address}</Text>}

      <View style={{ height: 10 }} />
      <Text style={styles.line}>• Fecha: {formatFecha(fecha)}</Text>
      <Text style={styles.line}>• Hora: {hora} hs</Text>
      <Text style={styles.line}>• Cancha de: {tipo}</Text>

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
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800', flex: 1 },
  price: { fontSize: 18, fontWeight: '800', color: '#0a7' },
  addr: { color: '#555', marginTop: 4, marginBottom: 8 },
  line: { marginBottom: 6, color: '#333' },
  payBtn: {
    marginTop: 20, backgroundColor: '#0a7', color: '#fff', textAlign: 'center',
    paddingVertical: 12, borderRadius: 10, fontWeight: '800',
  },
});
