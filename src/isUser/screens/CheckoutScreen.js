// src/isUser/screens/CheckoutScreen.js
import { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  return `${d}/${m}/${y}`;
}
const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');

export default function CheckoutScreen({ route, navigation }) {
  const { complejoId, name, address, fecha, hora, tipo, price, priceNum } = route.params || {};
  const priceLabel = toPrice(price);
  const fullPrice = Number(priceNum) || null;

  // 🟢 Seña 20% + comisión 8% (del total)
  const señaPct = 20;
  const comisionPct = 8;

  const señaMonto = useMemo(() => {
    if (!fullPrice) return 0;
    const senia = fullPrice * (señaPct / 100);
    const comision = fullPrice * (comisionPct / 100); // 8% siempre del total
    return Math.round(senia + comision);
  }, [fullPrice]);

  const totalConComision = useMemo(() => {
    if (!fullPrice) return 0;
    const comision = fullPrice * (comisionPct / 100);
    return Math.round(fullPrice + comision);
  }, [fullPrice]);

  const goTransferencia = (modo) => {
    navigation.navigate('Transferencia', {
      complejoId,
      name,
      address,
      fecha,
      hora,
      tipo,
      priceNum: fullPrice,
      modo, // 'senia' o 'total'
    });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.title}>{name || 'Sin nombre'}</Text>
        {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
      </View>

      {!!address && <Text style={styles.addr}>{address}</Text>}
      <View style={{ height: 10 }} />
      <Text style={styles.line}>• Fecha: {formatFecha(fecha)}</Text>
      <Text style={styles.line}>• Hora: {hora} hs</Text>
      <Text style={styles.line}>• Cancha de: {tipo}</Text>

      <View style={{ marginTop: 14 }}>
        <Text style={styles.seccion}>Opciones de pago</Text>
        <Text style={styles.subtle}>
          Podés transferir solo la <Text style={{ fontWeight: '800' }}>seña del 20%</Text> más
          la comisión del <Text style={{ fontWeight: '800' }}>8%</Text> ({señaMonto.toLocaleString('es-AR')} ARS),
          o pagar el <Text style={{ fontWeight: '800' }}>total</Text> ({totalConComision.toLocaleString('es-AR')} ARS) con la misma comisión.
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => goTransferencia('senia')}
        style={[styles.payBtn, { backgroundColor: '#0a7' }]}
      >
        <Text style={styles.payBtnText}>Pagar seña (20% + 8%)</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => goTransferencia('total')}
        style={[styles.payBtn, { backgroundColor: '#0a7', marginTop: 10 }]}
      >
        <Text style={styles.payBtnText}>Pagar total (+8%)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800', flex: 1 },
  price: { fontSize: 18, fontWeight: '800', color: '#0a7' },
  addr: { color: '#555', marginTop: 4, marginBottom: 8 },
  line: { marginBottom: 6, color: '#333' },
  seccion: { fontSize: 16, fontWeight: '800', marginBottom: 6, marginTop: 4 },
  subtle: { color: '#444' },
  payBtn: {
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  payBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
