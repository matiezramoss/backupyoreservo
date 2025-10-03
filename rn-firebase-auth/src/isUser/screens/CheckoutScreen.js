// src/isUser/screens/CheckoutScreen.js
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, Linking, Platform } from 'react-native';

/** Utilidades de formato (idénticas a las usadas en otras pantallas) */
function formatFecha(fechaStr) {
  if (!fechaStr) return '';
  const [y, m, d] = String(fechaStr).split('-');
  return `${d}/${m}/${y}`;
}
const toPrice = (p) => (p ? (/^\$/.test(p) ? p : `$${p}`) : '');

/** Helpers locales */
const BASE_URL =
  process.env.EXPO_PUBLIC_MP_BASE_URL ||
  process.env.MP_BASE_URL || // por si quedó así en algún entorno
  'https://futbol-mp-backend.onrender.com';

// "$31.870" -> 31870 (pesos enteros). "2.345" -> 2345
function parsePriceLabelPesos(label) {
  if (!label) return null;
  try {
    const onlyDigits = String(label).replace(/[^\d]/g, '');
    const n = Number(onlyDigits);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

// número seguro (p.ej. si ya viene como 2345)
function toSafeNumber(n) {
  if (typeof n === 'number' && Number.isFinite(n)) return Math.round(n);
  const fromLabel = parsePriceLabelPesos(n);
  return fromLabel ?? null;
}

export default function CheckoutScreen({ route }) {
  const { name, address, fecha, hora, tipo, price, priceNum, complejoId } = route.params || {};

  // monto final en pesos enteros (sin decimales)
  const amount = useMemo(() => {
    const candidate = toSafeNumber(priceNum ?? price);
    return candidate ?? 0;
  }, [priceNum, price]);

  const priceLabel = useMemo(() => toPrice(amount), [amount]);

  const [busy, setBusy] = useState(false);

  const openUrl = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
      else Alert.alert('Pago', 'No se pudo abrir el navegador.');
    } catch (e) {
      Alert.alert('Pago', String(e?.message || e));
    }
  };

  const onPay = async () => {
    if (!BASE_URL) {
      Alert.alert('Configuración faltante', 'No está definido EXPO_PUBLIC_MP_BASE_URL.');
      return;
    }
    if (!amount || amount <= 0) {
      Alert.alert('Pago', 'Monto inválido.');
      return;
    }

    try {
      setBusy(true);

      // ping de salud (opcional, útil para "despertar" Render free)
      try {
        await fetch(`${BASE_URL}/health`, { method: 'GET' });
      } catch {}

      const title = `Reserva F${tipo} ${fecha} ${hora}`;
      const resp = await fetch(`${BASE_URL}/mp/create-preference`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          quantity: 1,
          unit_price: amount,
          external_reference: `${complejoId || 'complex'}|${fecha}|${hora}|F${tipo}`,
          payer: {},
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.message || `HTTP ${resp.status}`);
      }

      const redir = data?.init_point || data?.sandbox_init_point;
      if (!redir) throw new Error('No se recibió URL de pago.');

      await openUrl(redir);
    } catch (e) {
      Alert.alert('Pago', `create-preference falló: ${JSON.stringify({ error: true, message: String(e?.message || e) })}`);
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

      <TouchableOpacity
        onPress={onPay}
        style={[styles.payBtn, busy && { opacity: 0.7 }]}
        activeOpacity={0.8}
        disabled={busy}
      >
        {busy ? (
          <View style={styles.busyRow}>
            <ActivityIndicator color="#fff" />
            <Text style={styles.busyTxt}>Preparando pago…</Text>
          </View>
        ) : (
          <Text style={styles.payTxt}>Continuar al pago</Text>
        )}
      </TouchableOpacity>

      {!!__DEV__ && (
        <Text style={styles.devHint}>
          {`[DEV] BASE_URL = ${BASE_URL}\nMonto enviado: ${amount}`}
        </Text>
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
    alignItems: 'center', justifyContent: 'center', paddingVertical: 12,
  },
  payTxt: { color: '#fff', fontWeight: '800' },
  busyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  busyTxt: { color: '#fff', fontWeight: '800' },

  devHint: { marginTop: 16, color: '#999', fontSize: 12 },
});
