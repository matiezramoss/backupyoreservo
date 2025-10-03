// // src/isUser/screens/CheckoutScreen.js
// import React, { useMemo, useState } from 'react';
// import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
// import * as WebBrowser from 'expo-web-browser';

// // 👇 Base del backend MP (no toco tu estructura, sólo lo importo si lo tenés);
// // si no tenés este archivo, dejá la constante inline.
// import { MP_BASE_URL } from '../../services/mp'; // asegúrate que exporte tu URL de Render
// // Si no tenés src/services/mp.js, descomentá la siguiente línea y borrá el import de arriba:
// // const MP_BASE_URL = 'https://futbol-mp-backend.onrender.com';

// function formatFecha(fechaStr) {
//   if (!fechaStr) return '';
//   const [y, m, d] = fechaStr.split('-');
//   return `${d}/${m}/${y}`;
// }
// const toPriceLabel = (n) => {
//   if (n == null) return '';
//   try { return '$' + Number(n).toLocaleString('es-AR'); }
//   catch { return `$${n}`; }
// };

// // ⛑️ Usamos el mismo redondeo que el backend (Math.round)
// const roundMoney = (n) => Math.round(Number(n) || 0);

// export default function CheckoutScreen({ route }) {
//   const { name, address, fecha, hora, tipo, price, priceNum, complejoId } = route.params || {};
//   // priceNum debería venir como número. Si viene label, lo intento parsear.
//   const fullPrice = useMemo(() => {
//     if (typeof priceNum === 'number' && Number.isFinite(priceNum)) return priceNum;
//     if (typeof price === 'string') {
//       // intento parsear: "$31.870" -> 31870
//       const cleaned = price.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
//       const n = Number(cleaned);
//       if (Number.isFinite(n)) return n;
//     }
//     return null;
//   }, [priceNum, price]);

//   const [paying, setPaying] = useState(null); // 'deposit' | 'full' | null

//   const señaPctDefault = 30; // mostrás 30% por defecto en la UI (el servidor puede tener su propio default)
//   const señaMonto = useMemo(() => {
//     if (fullPrice == null) return null;
//     return roundMoney(fullPrice * señaPctDefault / 100);
//   }, [fullPrice]);

//   const priceLabel = fullPrice != null ? toPriceLabel(fullPrice) : (price || '');

//   async function goPay(depositPct) {
//     try {
//       // spinner específico según botón
//       setPaying(depositPct === 100 ? 'full' : 'deposit');

//       // ping rápido de salud
//       try {
//         const ping = await fetch(`${MP_BASE_URL}/health`);
//         const t = await ping.text();
//         console.log('[MP] /health =>', t);
//       } catch (e) {
//         console.log('[MP] /health error (no es crítico):', String(e?.message || e));
//       }

//       // Armamos el body para crear preferencia
//       const body = {
//         title: `Reserva F${tipo} — ${name ?? 'Complejo'}`,
//         quantity: 1,
//         unit_price: fullPrice ?? 0,         // PRECIO TOTAL (el server aplica seña o total)
//         external_reference: `${complejoId || 'cx'}|${fecha}|${tipo}|${hora}`, // útil para tu webhook
//         payer: {},                          // si querés, podés mandar email del usuario logueado
//         deposit_pct: depositPct,            // 30 para seña, 100 para total
//       };

//       const res = await fetch(`${MP_BASE_URL}/mp/create-preference`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(body),
//       });

//       if (!res.ok) {
//         const tx = await res.text();
//         throw new Error(`MP error ${res.status}: ${tx}`);
//       }

//       const pref = await res.json();
//       console.log('[MP] preference =', pref);

//       // Elegimos URL: si estás en sandbox, usá sandbox_init_point; en prod, init_point
//       const url = pref.init_point || pref.sandbox_init_point;
//       if (!url) throw new Error('No recibí URL de checkout');

//       // Abrimos el navegador embebido
//       const result = await WebBrowser.openBrowserAsync(url);
//       console.log('[MP] browser result:', result);

//       // Tip: si querés cerrar spinner al volver, lo hago abajo en finally.
//       // Confirmación real de pago la vas a tener por webhook (y ahí confirmás reserva).
//     } catch (e) {
//       console.log('[MP] error:', e);
//       Alert.alert('Pago', String(e?.message || e));
//     } finally {
//       setPaying(null);
//     }
//   }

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

//       {/* Info de seña */}


//       {/* Botón: seña */}
//       <TouchableOpacity
//         disabled={paying !== null || fullPrice == null}
//         onPress={() => goPay(30)} // 👈 seña 30%
//         style={[styles.payBtn, paying === 'deposit' && styles.payBtnBusy, { marginTop: 18 }]}
//         activeOpacity={0.9}
//       >
//         {paying === 'deposit' ? (
//           <ActivityIndicator color="#fff" />
//         ) : (
//           <Text style={styles.payBtnTxt}>Continuar con la reserva (seña {señaPctDefault}%)</Text>
//         )}
//       </TouchableOpacity>

//       {/* Botón: total */}
//       <TouchableOpacity
//         disabled={paying !== null || fullPrice == null}
//         onPress={() => goPay(100)} // 👈 total
//         style={[styles.payBtnOutline, paying === 'full' && styles.payBtnOutlineBusy]}
//         activeOpacity={0.9}
//       >
//         {paying === 'full' ? (
//           <ActivityIndicator />
//         ) : (
//           <Text style={styles.payBtnOutlineTxt}>Pagar total ahora</Text>
//         )}
//       </TouchableOpacity>

//       {fullPrice == null && (
//         <Text style={{ marginTop: 10, color: '#b00', fontWeight: '700' }}>
//           No se pudo determinar el precio numérico. Volvé atrás y reintentá.
//         </Text>
//       )}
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

//   seccion: { fontWeight: '900', color: '#111', marginBottom: 4 },
//   subtle: { color: '#555' },

//   payBtn: {
//     marginTop: 20,
//     backgroundColor: '#0a7',
//     borderRadius: 10,
//     paddingVertical: 12,
//     alignItems: 'center',
//   },
//   payBtnBusy: { opacity: 0.7 },
//   payBtnTxt: { color: '#fff', fontWeight: '900' },

//   payBtnOutline: {
//     marginTop: 10,
//     backgroundColor: '#fff',
//     borderWidth: 2,
//     borderColor: '#0a7',
//     borderRadius: 10,
//     paddingVertical: 12,
//     alignItems: 'center',
//   },
//   payBtnOutlineBusy: { opacity: 0.7 },
//   payBtnOutlineTxt: { color: '#0a7', fontWeight: '900' },
// });











      // {fullPrice != null && (
      //   <View style={{ marginTop: 14 }}>
      //     <Text style={styles.seccion}>Opciones de pago</Text>
      //     <Text style={styles.subtle}>
      //       Podés pagar solo la <Text style={{ fontWeight: '800' }}>seña {señaPctDefault}%</Text> ahora
      //       y el resto en el complejo, o pagar el <Text style={{ fontWeight: '800' }}>total</Text> ahora.
      //     </Text>
      //     <Text style={[styles.subtle, { marginTop: 4 }]}>
      //       Seña estimada: <Text style={{ fontWeight: '800' }}>{toPriceLabel(señaMonto)}</Text>
      //     </Text>
      //   </View>
      // )}









      // src/isUser/screens/CheckoutScreen.js// src/isUser/screens/CheckoutScreen.js
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { MP_BASE_URL } from '../../services/mp';
import { useAuth } from '../../context/AuthProvider';

function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = fechaStr.split('-');
  return `${d}/${m}/${y}`;
}
const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');
const toPriceLabel = (n) => {
  try { return `$${Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`; }
  catch { return `$${n}`; }
};

async function createPreference(payload) {
  console.log('[MP] createPreference payload =>', JSON.stringify(payload));
  const res = await fetch(`${MP_BASE_URL}/mp/create-preference`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const tx = await res.text().catch(() => '');
    throw new Error(`Error MP: ${res.status} ${tx}`);
  }
  return res.json();
}

export default function CheckoutScreen({ route }) {
  const { user } = useAuth();
  const { complejoId, name, address, fecha, hora, tipo, price, priceNum } = route.params || {};
  const priceLabel = toPrice(price);
  const fullPrice = Number(priceNum) || null;

  const [busy, setBusy] = useState(false);

  // clave que después usarás para identificar la reserva en webhook
  const externalRef = useMemo(
    () => `${complejoId || 'complex'}|${fecha}|${tipo}|${hora}`,
    [complejoId, fecha, tipo, hora]
  );

  const basePayload = useMemo(() => ({
    title: `Reserva F${tipo} — ${name || 'Complejo'}`,
    unit_price: Number(priceNum) || 0,               // precio total real de la cancha
    external_reference: externalRef,
    payer: { email: user?.email || '' },             // ayuda a autocompletar MP
  }), [tipo, name, priceNum, externalRef, user]);

  const señaPctDefault = 30;
  const señaMonto = useMemo(() => {
    if (fullPrice == null) return null;
    return Math.round((fullPrice * señaPctDefault) / 100 * 100) / 100;
  }, [fullPrice]);

  const openMP = async (payFullFlag) => {
    try {
      setBusy(true);

      // Si payFullFlag === true → 100%
      // Si payFullFlag === false → porcentaje (30 por default)
      const payload = payFullFlag
        ? { ...basePayload, payFull: true }
        : { ...basePayload, payFull: false, deposit_pct: señaPctDefault };

      console.log('[MP] abrir checkout — payFull =', payFullFlag);
      const pref = await createPreference(payload);
      console.log('[MP] preference =', pref);

      const url = pref?.init_point || pref?.sandbox_init_point;
      if (!url) throw new Error('MP no devolvió URL de checkout.');

      await WebBrowser.openBrowserAsync(url, {
        dismissButtonStyle: 'done',
        presentationStyle: 'pageSheet',
      });
    } catch (e) {
      Alert.alert('Pago', String(e?.message || e));
    } finally {
      setBusy(false);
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

      {/* Sección informativa de opciones de pago */}
      {fullPrice != null && (
        <View style={{ marginTop: 14 }}>
          <Text style={styles.seccion}>Opciones de pago</Text>
          <Text style={styles.subtle}>
            Podés pagar solo la <Text style={{ fontWeight: '800' }}>seña {señaPctDefault}%</Text> ahora
            y el resto en el complejo, o pagar el <Text style={{ fontWeight: '800' }}>total</Text> ahora.
          </Text>
          <Text style={[styles.subtle, { marginTop: 4 }]}>
            Seña estimada: <Text style={{ fontWeight: '800' }}>{toPriceLabel(señaMonto)}</Text>
          </Text>
        </View>
      )}

      {busy ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={{ marginTop: 8, color: '#666', fontWeight: '700' }}>Abriendo Mercado Pago…</Text>
        </View>
      ) : (
        <>
          <Text
            onPress={() => openMP(false)}   // <<<< Seña (30%)
            style={[styles.payBtn, { backgroundColor: '#0a7' }]}
          >
            Pagar reserva del {señaPctDefault}% 
          </Text>

          <Text
            onPress={() => openMP(true)}    // <<<< Total (100%)
            style={[styles.payBtn, { backgroundColor: '#0a7', marginTop: 10 }]}
          >
            PAGAR TOTAL
          </Text>
        </>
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

  seccion: { fontSize: 16, fontWeight: '800', marginBottom: 6, marginTop: 4 },
  subtle: { color: '#444' },

  payBtn: {
    marginTop: 20, backgroundColor: '#0a7', color: '#fff', textAlign: 'center',
    paddingVertical: 12, borderRadius: 10, fontWeight: '800',
  },
  center: { alignItems: 'center', justifyContent: 'center', marginTop: 20 },
});
