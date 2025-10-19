// src/isUser/screens/CheckoutScreen.js
import { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  return `${d}/${m}/${y}`;
}

const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');
const money = (n) => {
  const x = Number(n || 0);
  try { return `${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })} ARS`; }
  catch { return `${x} ARS`; }
};

export default function CheckoutScreen({ route, navigation }) {
  const { complejoId, name, address, fecha, hora, tipo, price, priceNum } = route?.params || {};
  const priceLabel = toPrice(price);
  const totalCancha = Number(priceNum) || 0;

  // Reglas:
  // - Comisión = max(8% del total, $3000)
  // - Seña = 20% del total + comisión
  // - Total = 100% del total + comisión
  const comisionPct = 8;
  const comision = useMemo(() => {
    const pct = Math.round(totalCancha * (comisionPct / 100));
    return Math.max(pct, 3000);
  }, [totalCancha]);

  const seniaBase = useMemo(() => Math.round(totalCancha * 0.20), [totalCancha]);
  const seniaTotal = useMemo(() => Math.round(seniaBase + comision), [seniaBase, comision]);
  const totalConComision = useMemo(() => Math.round(totalCancha + comision), [totalCancha, comision]);

  const goTransferencia = (modo) => {
    navigation.navigate('Transferencia', {
      complejoId,
      name,
      address,
      fecha,
      hora,
      tipo,
      priceNum: totalCancha,
      modo, // 'senia' | 'total'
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
          Comisión: <Text style={{ fontWeight: '800' }}>
            {money(comision)} (máx. entre 8% del total y $3000)
          </Text>
        </Text>
        <Text style={[styles.subtle, { marginTop: 4 }]}>
          Seña (20% + comisión): <Text style={{ fontWeight: '800' }}>{money(seniaTotal)}</Text>
        </Text>
        <Text style={[styles.subtle, { marginTop: 4 }]}>
          Total (+ comisión): <Text style={{ fontWeight: '800' }}>{money(totalConComision)}</Text>
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => goTransferencia('senia')}
        style={[styles.payBtn, { backgroundColor: '#0a7' }]}
      >
        <Text style={styles.payBtnText}>Pagar seña (20% + comisión)</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => goTransferencia('total')}
        style={[styles.payBtn, { backgroundColor: '#0a7', marginTop: 10 }]}
      >
        <Text style={styles.payBtnText}>Pagar total (+ comisión)</Text>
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
