// // src/isUser/screens/CheckoutScreen.js
// import React from 'react';
// import { BASE_URL } from '../../services/mpClient';
// // import mp from '../../services/mpService';
// import { View, Text, StyleSheet, Alert } from 'react-native';
// import * as WebBrowser from 'expo-web-browser';
// import mp from '../../services/mpService'; // 👈 default con createMPPreference

// function formatFecha(fechaStr) {
//   if (!fechaStr) return '';
//   const [y, m, d] = fechaStr.split('-');
//   return `${d}/${m}/${y}`;  
// }
// const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');

// // Convierte "$2.345" -> 2345 (número)
// const parseAmount = (label) => {
//   if (!label) return 0;
//   const clean = String(label).replace(/[^\d.,]/g, '').replace('.', '').replace(',', '.');
//   const num = Number(clean);
//   return Number.isFinite(num) ? Math.round(num) : 0;
// };

// export default function CheckoutScreen({ route }) {
//   const { name, address, fecha, hora, tipo, price } = route.params || {};
//   const priceLabel = toPrice(price);

// const onPay = async () => {
//   try {
//     const unit_price = parseAmount(priceLabel);
//     if (!unit_price || unit_price <= 0) {
//       Alert.alert('Precio inválido', 'No se pudo determinar el monto a cobrar.');
//       return;
//     }

//     const external_reference = `tmp-${tipo || 'x'}-${fecha || ''}-${hora || ''}`.replace(/\s+/g, '');
//     const payload = {
//       title: name || 'Reserva',
//       quantity: 1,
//       unit_price,
//       external_reference,
//       payer: { email: 'test_user_123456@testuser.com' },
//     };

//     // Para verificar que la URL del backend quedó bien
//     console.log('[MP] BASE_URL =', BASE_URL);
//     const pref = await mp.createMPPreference(payload);
//     console.log('[MP] preference =', pref);

//     const url = pref?.sandbox_init_point || pref?.init_point;
//     if (!url) throw new Error('MP no devolvió URL de pago');

//     await WebBrowser.openBrowserAsync(url);
//   } catch (err) {
//     console.log('[MP] create preference error =>', err);
//     // intento ping de salud para saber si el backend está vivo
//     try {
//       const health = await fetch(`${BASE_URL}/health`).then((r) => r.text());
//       console.log('[MP] /health =>', health);
//     } catch (e) {
//       console.log('[MP] /health failed =>', e);
//     }
//     Alert.alert('Error', `No se pudo iniciar el pago.\n${String(err?.message || err)}`);
//   }
// };

//   return (
//     <View style={styles.wrap}>
//       {/* fila nombre + precio */}
//       <View style={styles.row}>
//         <Text style={styles.title}>{name || 'Sin nombre'}</Text>
//         {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
//       </View>

//       {!!address && <Text style={styles.addr}>{address}</Text>}

//       <View style={{ height: 10 }} />
//       <Text style={styles.line}>• Fecha: {formatFecha(fecha)}</Text>
//       <Text style={styles.line}>• Hora: {hora} hs</Text>
//       <Text style={styles.line}>• Cancha de: {tipo}</Text>

//       <Text onPress={onPay} style={styles.payBtn}>
//         Continuar al pago
//       </Text>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   wrap: { flex: 1, padding: 16 },
//   row: { flexDirection: 'row', alignItems: 'center' },
//   title: { fontSize: 18, fontWeight: '800', flex: 1 },
//   price: { fontSize: 18, fontWeight: '800', color: '#0a7' },
//   addr: { color: '#555', marginTop: 4, marginBottom: 8 },
//   line: { marginBottom: 6, color: '#333' },
//   payBtn: {
//     marginTop: 20, backgroundColor: '#0a7', color: '#fff', textAlign: 'center',
//     paddingVertical: 12, borderRadius: 10, fontWeight: '800',
//   },
// });

// src/isUser/screens/CheckoutScreen.js
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { BASE_URL } from '../../services/mpClient';
import mp from '../../services/mpService';

// ==== helpers ===============================================================
function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = String(fechaStr).split('-');
  return `${d}/${m}/${y}`;
}
const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');

// "$2.345,67" -> 2345.67
function parseAmount(label) {
  if (!label) return 0;
  const n = String(label).replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
  const v = parseFloat(n);
  return Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
}

function withTimeout(promise, ms, label = 'timeout') {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(label)), ms);
    promise
      .then((v) => {
        clearTimeout(t);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(t);
        reject(e);
      });
  });
}
// ============================================================================
export default function CheckoutScreen({ route }) {
  const { name, address, fecha, hora, tipo, price } = route.params || {};
  const priceLabel = toPrice(price);

  const onPay = async () => {
    try {
      console.log('[MP] BASE_URL =', BASE_URL);

      const unit_price = parseAmount(priceLabel);
      if (!unit_price || unit_price <= 0) {
        Alert.alert('Precio inválido', 'No se pudo determinar el monto a cobrar.');
        return;
      }

      // 1) Warm-up del backend (Render puede estar dormido)
      try {
        const ping = await withTimeout(fetch(`${BASE_URL}/health`), 5000, 'health timeout');
        const txt = await ping.text();
        console.log('[MP] /health =>', txt);
        await new Promise((r) => setTimeout(r, 300));
      } catch (e) {
        console.log('[MP] /health failed =>', e);
      }

      // 2) Crear preferencia
      const external_reference = `tmp-${tipo || 'x'}-${fecha || ''}-${hora || ''}`.replace(/\s+/g, '');
      const payload = {
        title: name || 'Reserva',
        quantity: 1,
        unit_price, // ARS
        external_reference,
        // En sandbox usá un mail de prueba
        payer: { email: 'test_user_123456@testuser.com' },
      };

      const pref = await withTimeout(
        mp.createMPPreference(payload),
        12000,
        'createPreference timeout'
      );
      console.log('[MP] preference =', pref);

      const url = pref?.sandbox_init_point || pref?.init_point;
      if (!url) throw new Error('MP no devolvió URL de pago');

      await WebBrowser.openBrowserAsync(url);
    } catch (err) {
      console.log('[MP] create preference error =>', err);
      const msg = String(err?.message || err || 'Error desconocido');
      Alert.alert('Error', `No se pudo iniciar el pago.\n${msg}`);
    }
  };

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

      <Text onPress={onPay} style={styles.payBtn}>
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
    marginTop: 20,
    backgroundColor: '#0a7',
    color: '#fff',
    textAlign: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    fontWeight: '800',
  },
});
