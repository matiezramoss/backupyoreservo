// src/isUser/screens/BookingDetailScreen.js
import { useRoute } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import * as Print from 'expo-print';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { buildBookingReceiptHTML } from '../../services/pdf';

const pad2 = (n) => String(n).padStart(2, '0');
const toPrice = (n) => {
  try { return `$${Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`; }
  catch { return `$${n}`; }
};
const normalizeHora = (hhmm) => {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return String(hhmm || '');
  return `${pad2(Number(m[1]))}:${m[2]}`;
};
const ymdToDMY = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = String(ymd).split('-');
  return `${d}/${m}/${y}`;
};

export default function BookingDetailScreen() {
  const route = useRoute();
  /**
   * Espera params mínimos:
   * {
   *   id, complejoNombre, complejoDireccion,
   *   fecha (YYYY-MM-DD), hora (HH:mm), tipo, estado ('confirmada'/'pendiente'/...),
   *   priceNum (opcional), paidAmount (opcional), pctPaid (opcional 30/100), externalRef (opcional)
   * }
   * Si tenés más campos, se muestran igual en el PDF (extras).
   */
  const {
    id,
    complejoNombre,
    complejoDireccion,
    fecha,
    hora,
    tipo,
    estado,
    priceNum,
    paidAmount,
    pctPaid,
    externalRef,
    // por si mandás extras
    jugadorNombre,
    jugadorEmail,
    jugadorTelefono,
  } = route.params || {};

  const [busyPdf, setBusyPdf] = useState(false);
  const [busyReminder, setBusyReminder] = useState(false);

  const montoTotalLabel = useMemo(() => (priceNum != null ? toPrice(priceNum) : '—'), [priceNum]);
  const montoPagadoLabel = useMemo(
    () => (paidAmount != null ? toPrice(paidAmount) : pctPaid ? `${pctPaid}%` : '—'),
    [paidAmount, pctPaid]
  );

  const onPrint = async () => {
    try {
      setBusyPdf(true);

      const html = buildBookingReceiptHTML({
        bookingId: id,
        complejoNombre: complejoNombre || '—',
        complejoDireccion: complejoDireccion || '—',
        fechaDMY: ymdToDMY(fecha),
        hora: normalizeHora(hora),
        tipo: String(tipo || '—'),
        estado: (estado || '').toUpperCase(),
        montoTotalLabel,
        montoPagadoLabel,
        externalRef: externalRef || '',
        jugadorNombre: jugadorNombre || '',
        jugadorEmail: jugadorEmail || '',
        jugadorTelefono: jugadorTelefono || '',
        generadoEn: new Date(),
      });

      const { uri } = await Print.printToFileAsync({ html });
      Alert.alert('Comprobante', 'PDF generado con éxito.\nPodés compartirlo o guardarlo desde el visor del sistema.');
      // Abrir el diálogo nativo para compartir/guardar
      await Print.printAsync({ uri });
    } catch (e) {
      Alert.alert('PDF', String(e?.message || e));
    } finally {
      setBusyPdf(false);
    }
  };

  const onScheduleReminder = async () => {
    try {
      setBusyReminder(true);

      // Pedir permiso si no está concedido
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permisos', 'Habilitá las notificaciones para agendar recordatorios.');
        return;
      }

      // Recordatorio: 1 hora antes del horario (si podemos)
      let when = new Date();
      try {
        const [y, m, d] = String(fecha).split('-').map(Number);
        const [hh, mm] = String(hora).split(':').map(Number);
        const target = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
        const oneHourBefore = new Date(target.getTime() - 60 * 60 * 1000);
        when = oneHourBefore > new Date() ? oneHourBefore : new Date(Date.now() + 60 * 1000);
      } catch (_) {
        // fallback: 1 minuto a futuro
        when = new Date(Date.now() + 60 * 1000);
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '¡Recordatorio de tu reserva!',
          body: `F${tipo} en ${complejoNombre} — ${ymdToDMY(fecha)} ${normalizeHora(hora)}hs.`,
          sound: 'default',
        },
        trigger: when,
      });

      Alert.alert('Listo', 'Te avisamos antes de tu reserva.');
    } catch (e) {
      Alert.alert('Recordatorio', String(e?.message || e));
    } finally {
      setBusyReminder(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.h1}>Reserva</Text>

      <Row k="Complejo" v={complejoNombre} />
      <Row k="Dirección" v={complejoDireccion} />
      <Row k="Fecha" v={ymdToDMY(fecha)} />
      <Row k="Hora" v={`${normalizeHora(hora)} hs`} />
      <Row k="Cancha" v={`F${tipo}`} />
      <Row k="Estado" v={(estado || '').toUpperCase()} />
      <Row k="Total" v={montoTotalLabel} />
      <Row k="Pagado" v={montoPagadoLabel} />

      <View style={{ height: 14 }} />

      {busyPdf ? (
        <BusyBtn label="Generando PDF…" />
      ) : (
        <ActionBtn label="Generar comprobante (PDF)" onPress={onPrint} />
      )}

      {busyReminder ? (
        <BusyBtn label="Agendando recordatorio…" />
      ) : (
        <ActionBtn outline label="Agregar recordatorio" onPress={onScheduleReminder} />
      )}
    </View>
  );
}

function Row({ k, v }) {
  if (!v) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v} numberOfLines={2}>{v}</Text>
    </View>
  );
}

function ActionBtn({ label, onPress, outline }) {
  return (
    <Text
      onPress={onPress}
      style={[
        styles.btn,
        outline ? styles.btnOutline : styles.btnSolid,
        outline ? { color: '#0a7' } : { color: '#fff' },
      ]}
    >
      {label}
    </Text>
  );
}

function BusyBtn({ label }) {
  return (
    <View style={[styles.btn, styles.btnSolid, { flexDirection: 'row', justifyContent: 'center', gap: 8 }]}>
      <ActivityIndicator color="#fff" />
      <Text style={{ color: '#fff', fontWeight: '800' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  h1: { fontSize: 20, fontWeight: '900', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  k: { width: 110, color: '#666', fontWeight: '700' },
  v: { flex: 1, color: '#111', fontWeight: '700' },

  btn: {
    marginTop: 12,
    textAlign: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    fontWeight: '800',
  },
  btnSolid: { backgroundColor: '#0a7' },
  btnOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#0a7' },
});
