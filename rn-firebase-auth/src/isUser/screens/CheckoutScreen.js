
// // src/isUser/screens/CheckoutScreen.js
// import { MP_BASE_URL } from '../../services/mp';
// import React, { useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   Alert,
//   TouchableOpacity,
//   ActivityIndicator,
//   Modal,
//   Platform,
//   ToastAndroid,
// } from 'react-native';
// import * as WebBrowser from 'expo-web-browser';

// const BASE_URL = process.env.EXPO_PUBLIC_MP_BASE_URL || '';

// function formatFecha(fechaStr) {
//   if (!fechaStr) return '';
//   const [y, m, d] = String(fechaStr).split('-');
//   return `${d}/${m}/${y}`;
// }
// const toPrice = (p) => (p ? (/^\$/.test(String(p)) ? String(p) : `$${p}`) : '');

// function toast(msg) {
//   if (Platform.OS === 'android') {
//     ToastAndroid.show(msg, ToastAndroid.SHORT);
//   } else {
//     Alert.alert('Info', msg);
//   }
// }

// export default function CheckoutScreen({ route, navigation }) {
//   const { name, address, fecha, hora, tipo, price, complejoId, uid } = route.params || {};

//   const priceNumber = useMemo(() => {
//     if (typeof price === 'number') return price;
//     if (!price) return 0;
//     const n = Number(String(price).replace(/[^\d.]/g, ''));
//     return Number.isFinite(n) ? n : 0;
//   }, [price]);

//   const priceLabel = toPrice(priceNumber);
//   const [loading, setLoading] = useState(false);

//   // external_reference ENRIQUECIDO para que el webhook sepa qué crear
//   // formato: `${complejoId}::${fecha}|${tipo}|${hora}::${uid}`
//   const external_reference = useMemo(() => {
//     const u = uid || 'mp-user';
//     return `${String(complejoId || '')}::${String(fecha)}|${String(tipo)}|${String(hora)}::${u}`;
//   }, [complejoId, fecha, tipo, hora, uid]);

//   const checkStatus = async () => {
//     try {
//       const url = `${BASE_URL}/mp/check-status?external_reference=${encodeURIComponent(external_reference)}`;
//       const r = await fetch(url);
//       if (!r.ok) {
//         const msg = await r.text();
//         throw new Error(msg);
//       }
//       const json = await r.json();
//       return json; // { approved: boolean, status?: string }
//     } catch (e) {
//       console.log('[MP] check-status error:', e?.message || e);
//       return { approved: false };
//     }
//   };

//   const onPay = async () => {
//     try {
//       if (!BASE_URL) {
//         Alert.alert('Configuración faltante', 'No está definido EXPO_PUBLIC_MP_BASE_URL.');
//         return;
//       }
//       if (!complejoId || !fecha || !tipo || !hora) {
//         Alert.alert('Datos incompletos', 'Faltan datos para la reserva (complejo/fecha/tipo/hora).');
//         return;
//       }
//       if (!priceNumber || priceNumber <= 0) {
//         Alert.alert('Precio inválido', 'No hay un precio de reserva válido.');
//         return;
//       }

//       setLoading(true);

//       // Opcional: ping /health
//       try {
//         const health = await fetch(`${BASE_URL}/health`);
//         const text = await health.text();
//         console.log('[MP] /health =>', text);
//       } catch (e) {
//         console.log('[MP] /health error (ignorable):', e?.message || e);
//       }

//       // Crear preferencia (con external_reference enriquecido)
//       const body = {
//         title: name ? `Reserva ${name}` : 'Reserva',
//         quantity: 1,
//         unit_price: priceNumber,
//         external_reference,
//         payer: {},
//       };

//       const resp = await fetch(`${BASE_URL}/mp/create-preference`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(body),
//       });

//       if (!resp.ok) {
//         const msg = await resp.text();
//         throw new Error(`create-preference falló: ${msg}`);
//       }

//       const pref = await resp.json();
//       console.log('[MP] preference =', pref);

//       const url = pref?.sandbox_init_point || pref?.init_point || null;
//       if (!url) throw new Error('No recibimos init_point de Mercado Pago.');

//       // Abrir MP
//       await WebBrowser.openBrowserAsync(url);

//       // Al volver del browser: verificar estado
//       const status = await checkStatus();
//       if (status.approved) {
//         toast('¡Pago aprobado! Tu reserva fue creada.');
//         // Si querés, redirigimos a Mis reservas:
//         // navigation.navigate('MyBookings');
//       } else {
//         toast('No se registró un pago aprobado. Si cancelaste, podés reintentar.');
//       }
//     } catch (e) {
//       Alert.alert('Pago', String(e?.message || e));
//     } finally {
//       setLoading(false);
//     }
//   };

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

//       <TouchableOpacity
//         onPress={onPay}
//         activeOpacity={0.9}
//         disabled={loading}
//         style={[styles.payBtn, loading && styles.payBtnDisabled]}
//       >
//         <Text style={styles.payBtnTxt}>
//           {loading ? 'Preparando…' : 'Continuar al pago'}
//         </Text>
//       </TouchableOpacity>

//       {/* Overlay de carga */}
//       <Modal visible={loading} transparent animationType="fade">
//         <View style={styles.overlay}>
//           <View style={styles.overlayBox}>
//             <ActivityIndicator size="large" />
//             <Text style={styles.overlayTxt}>Abriendo Mercado Pago…</Text>
//           </View>
//         </View>
//       </Modal>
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
//     marginTop: 20,
//     backgroundColor: '#0a7',
//     borderRadius: 10,
//     paddingVertical: 12,
//     alignItems: 'center',
//   },
//   payBtnDisabled: { opacity: 0.7 },
//   payBtnTxt: { color: '#fff', fontWeight: '800' },

//   // Overlay spinner
//   overlay: {
//     flex: 1, backgroundColor: 'rgba(0,0,0,0.25)',
//     alignItems: 'center', justifyContent: 'center',
//   },
//   overlayBox: {
//     backgroundColor: '#fff', borderRadius: 14,
//     paddingVertical: 18, paddingHorizontal: 18,
//     alignItems: 'center', minWidth: 220,
//   },
//   overlayTxt: { marginTop: 10, fontWeight: '700', color: '#111' },
// });


// src/isUser/screens/CheckoutScreen.js
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';

// ==== helpers de formato ====
function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = String(fechaStr).split('-');
  return `${d}/${m}/${y}`;
}

// "$31.870"  -> 31870
// "31.870"   -> 31870
// "31.870,50"-> 3187050  (si alguna vez usaras centavos)
// Criterio: ARS entero -> nos quedamos con SOLO dígitos.
function parseArsToInt(moneyLike) {
  if (moneyLike == null) return null;
  const digits = String(moneyLike).replace(/[^\d]/g, '');
  if (!digits) return null;
  // Si alguna vez mandaras centavos con coma (p.ej 31.870,50), esto daría 3187050.
  // Hoy trabajamos en enteros ARS, así que está OK.
  return Number(digits);
}

// $ + separador de miles con 'es-AR'
function formatArsInt(n) {
  try {
    return '$' + Number(n).toLocaleString('es-AR');
  } catch {
    return `$${n}`;
  }
}

// ==== env / backend ====
const MP_BASE_URL =
  process.env.EXPO_PUBLIC_MP_BASE_URL ||
  process.env.MP_BASE_URL || // fallback por si alguien lo definió así
  ''; // si está vacío, avisamos antes de pagar

export default function CheckoutScreen({ route }) {
  // params que venís mandando desde DisponibilidadScreen
  const {
    name,
    address,
    fecha,
    hora,
    tipo,
    price,      // string formateado (p.ej "$31.870")
    priceNum,   // número si vino (p.ej 31870)
  } = route.params || {};

  // Precio NUMÉRICO consistente (ARS entero)
  const amount = useMemo(() => {
    if (typeof priceNum === 'number' && Number.isFinite(priceNum)) {
      return Math.round(priceNum); // ya venía bien (31870)
    }
    const parsed = parseArsToInt(price); // "$31.870" -> 31870
    return parsed != null ? parsed : null;
  }, [priceNum, price]);

  // Texto a mostrar arriba: si ya viene formateado, NO lo toco
  const priceLabel = useMemo(() => {
    if (price && typeof price === 'string' && price.trim()) return price.trim();
    if (amount != null) return formatArsInt(amount); // "$31.870"
    return '';
  }, [price, amount]);

  const [paying, setPaying] = useState(false);

  const onPay = async () => {
    try {
      if (!MP_BASE_URL) {
        Alert.alert('Configuración faltante', 'No está definido EXPO_PUBLIC_MP_BASE_URL.');
        return;
      }
      if (amount == null) {
        Alert.alert('Precio inválido', 'No pudimos resolver el monto de la reserva.');
        return;
      }

      setPaying(true);

      // 1) opcional: /health
      try {
        const ping = await fetch(`${MP_BASE_URL}/health`).then((r) => r.text());
        console.log('[MP] /health =>', ping);
      } catch {}

      // 2) crear preferencia en TU backend
      const body = {
        title: name || 'Reserva',
        quantity: 1,
        unit_price: amount, // *** 31870 ***  (NO 31.87)
        external_reference: `reserva-${Date.now()}`, // si tenés un ID real, mandalo acá
        payer: { email: 'test_user_123456@testuser.com' }, // MP sandbox
      };

      const resp = await fetch(`${MP_BASE_URL}/mp/create-preference`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(JSON.stringify(data || {}));
      }

      console.log('[MP] preference =', JSON.stringify(data));

      const url = data?.sandbox_init_point || data?.init_point;
      if (!url) {
        throw new Error('El backend no devolvió init_point.');
      }

      // 3) abrir checkout de MP
      await Linking.openURL(url);

      // (Opcional) podrías mostrar un toast de "Redirigiendo a Mercado Pago..."
      // mientras se abre el navegador. El spinner ya queda hasta que vuelve el foco.
    } catch (e) {
      console.log('[MP] Error al iniciar pago:', e);
      Alert.alert('Pago', `create-preference falló:\n${String(e?.message || e)}`);
    } finally {
      setPaying(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {/* fila nombre + precio */}
      <View style={styles.row}>
        <Text style={styles.title} numberOfLines={1}>{name || 'Sin nombre'}</Text>
        {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
      </View>

      {!!address && <Text style={styles.addr} numberOfLines={2}>{address}</Text>}

      <View style={{ height: 10 }} />
      <Text style={styles.line}>• Fecha: {formatFecha(fecha)}</Text>
      <Text style={styles.line}>• Hora: {hora} hs</Text>
      <Text style={styles.line}>• Cancha de: {tipo}</Text>

      <TouchableOpacity
        onPress={onPay}
        style={[styles.payBtn, paying && { opacity: 0.6 }]}
        activeOpacity={0.9}
        disabled={paying}
      >
        <Text style={styles.payBtnTxt}>
          {paying ? 'Abriendo Mercado Pago…' : 'Continuar al pago'}
        </Text>
      </TouchableOpacity>

      {paying && (
        <View style={styles.spinnerOverlay}>
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 8, color: '#333', fontWeight: '700' }}>
            Preparando el pago…
          </Text>
        </View>
      )}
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
    marginTop: 20, backgroundColor: '#0a7', borderRadius: 10,
    paddingVertical: 12, alignItems: 'center',
  },
  payBtnTxt: { color: '#fff', fontWeight: '800' },

  spinnerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
