// src/isUser/screens/CheckoutScreen.js
import * as WebBrowser from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { MP_BASE_URL } from '../../services/mp';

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

export default function CheckoutScreen({ route, navigation }) {
  const { user } = useAuth();
  const { complejoId, name, address, fecha, hora, tipo, price, priceNum } = route.params || {};
  const priceLabel = toPrice(price);
  const fullPrice = Number(priceNum) || null;

  const [busy, setBusy] = useState(false);

  const externalRef = useMemo(
    () => `${complejoId || 'complex'}|${fecha}|${tipo}|${hora}`,
    [complejoId, fecha, tipo, hora]
  );

  const basePayload = useMemo(() => ({
    title: `Reserva F${tipo} — ${name || 'Complejo'}`,
    unit_price: Number(priceNum) || 0,
    external_reference: externalRef,
    payer: { email: user?.email || '' },
  }), [tipo, name, priceNum, externalRef, user]);

  const señaPctDefault = 30;
  const señaMonto = useMemo(() => {
    if (fullPrice == null) return null;
    return Math.round((fullPrice * señaPctDefault) / 100 * 100) / 100;
  }, [fullPrice]);

  const openMP = async (payFullFlag) => {
    try {
      setBusy(true);
      const payload = payFullFlag
        ? { ...basePayload, payFull: true }
        : { ...basePayload, payFull: false, deposit_pct: señaPctDefault };

      console.log('[MP] abrir checkout — payFull =', payFullFlag);
      const pref = await createPreference(payload);
      console.log('[MP] preference =', pref);

      const url = pref?.init_point || pref?.sandbox_init_point;
      if (!url) throw new Error('MP no devolvió URL de checkout.');

      // Abre el checkout y espera a que el usuario cierre/vuelva
      const result = await WebBrowser.openBrowserAsync(url, {
        dismissButtonStyle: 'done',
        presentationStyle: 'pageSheet',
      });

      // 👉 No asumimos aprobado. Decidimos navegación según cómo se cerró el webview:
      // - cancel/dismiss => el usuario salió/abandonó => PagoNoCompletado
      // - cualquier otro caso => vamos a PagoEstado (la confirmación real llega por webhook)
      const t = String(result?.type || '').toLowerCase();
      if (t === 'cancel' || t === 'dismiss' || t === 'opened') {
  navigation.replace('PagoNoCompletado');
} else {
  // Cualquier otro caso, esperamos confirmación real
  navigation.replace('PagoEstado');
}

    } catch (e) {
      // En error de creación de preferencia o apertura, informamos y nos quedamos en esta screen
      Alert.alert('Pago', String(e?.message || e));
    } finally {
      setBusy(false);
    }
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

      {fullPrice != null && (
        <View style={{ marginTop: 14 }}>
          <Text style={styles.seccion}>Opciones de pago</Text>
          <Text style={styles.subtle}>
            Podés pagar solo la <Text style={{ fontWeight: '800' }}>seña del {señaPctDefault}%</Text> ahora
            y el resto en el complejo, o pagar el <Text style={{ fontWeight: '800' }}>total</Text> ya.
          </Text>
          <Text style={[styles.subtle, { marginTop: 4 }]}>
            Seña estimada: <Text style={{ fontWeight: '800' }}>{toPriceLabel(señaMonto)}</Text>.
          </Text>
          <Text style={[styles.subtle, { marginTop: 4 }]}>
            Pueden generarse comisiones con un máximo de <Text style={{ fontWeight: '800' }}>AR$1000</Text> sobre el pago <Text style={{ fontWeight: '800' }}>total</Text> o <Text style={{ fontWeight: '800' }}>seña</Text>.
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
            onPress={() => openMP(false)}
            style={[styles.payBtn, { backgroundColor: '#0a7' }]}
          >
            Pagar reserva del {señaPctDefault}%
          </Text>
          <Text
            onPress={() => openMP(true)}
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
