
// src/isUser/screens/ReservaConfirmadaScreen.js
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MP_BASE_URL } from '../../services/mp';

function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  return `${d}/${m}/${y}`;
}

export default function ReservaConfirmadaScreen({ route, navigation }) {
  const reserva = route?.params?.reserva || {};
  const { complejoId, name, address, fecha, hora, tipo, price } = reserva;

  const external_reference = `${complejoId || 'complex'}|${fecha}|${tipo}|${hora}`;

  const abrirPDF = async () => {
    try {
      const url = `${MP_BASE_URL}/pdf/by-external/${encodeURIComponent(external_reference)}`;
      const can = await Linking.canOpenURL(url);
      if (!can) throw new Error('No se pudo abrir el PDF.');
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert('PDF', String(e?.message || e));
    }
  };

  return (
    <View style={s.wrap}>
      <Text style={s.h1}>¡Reserva confirmada!</Text>
      <Text style={s.p}>Tu pago fue registrado con éxito.</Text>

      <View style={s.card}>
        <Text style={s.line}><Text style={s.lbl}>Complejo: </Text>{name || '—'}</Text>
        {!!address && <Text style={s.line}><Text style={s.lbl}>Dirección: </Text>{address}</Text>}
        <Text style={s.line}><Text style={s.lbl}>Fecha: </Text>{formatFecha(fecha)}</Text>
        <Text style={s.line}><Text style={s.lbl}>Hora: </Text>{hora} hs</Text>
        <Text style={s.line}><Text style={s.lbl}>Cancha: </Text>F{tipo}</Text>
        {!!price && <Text style={s.line}><Text style={s.lbl}>Precio: </Text>${price}</Text>}
      </View>

      <TouchableOpacity style={s.btn} activeOpacity={0.9} onPress={abrirPDF}>
        <Text style={s.btnTxt}>Ver comprobante (PDF)</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[s.btn, { backgroundColor: '#eee' }]}
        activeOpacity={0.9}
        onPress={() => navigation.popToTop()}
      >
        <Text style={[s.btnTxt, { color: '#111' }]}>Volver al inicio</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  h1: { fontSize: 22, fontWeight: '900', color: '#0a7' },
  p: { marginTop: 6, color: '#333' },
  card: {
    marginTop: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  line: { marginBottom: 6, color: '#333' },
  lbl: { fontWeight: '800', color: '#111' },
  btn: {
    marginTop: 16,
    backgroundColor: '#0a7',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnTxt: { color: '#fff', fontWeight: '800' },
});
