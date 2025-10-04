// src/isUser/screens/ReservaConfirmadaScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { scheduleReservationReminder } from '../../services/localNotify';
import { generateReservationPdf } from '../../services/pdf'; // ya lo tenés

const pad2 = (n) => String(n).padStart(2, '0');
const formatFecha = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = String(ymd).split('-').map((x) => Number(x));
  return `${pad2(d)}/${pad2(m)}/${y}`;
};

export default function ReservaConfirmadaScreen({ route, navigation }) {
  // Espera estos params (todos vienen del flujo previo / Firestore)
  // NO rompe si algo falta; la UI se adapta.
  const {
    // Identificadores
    reservaId,
    complejoId,
    // Visual
    complejoName,
    complejoAddress,
    // Datos del turno
    fecha,   // 'YYYY-MM-DD'
    hora,    // 'HH:mm'
    tipo,    // ej 5,6,7,11
    // Importe cobrado
    chargedAmount, // número en ARS (lo que se cobró en MP)
    // Flags
    paidFull = false, // true si fue 100%, false si fue seña
  } = route.params || {};

  const { user } = useAuth();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [reminderId, setReminderId] = useState(null);
  const [reminderDone, setReminderDone] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: 'Reserva confirmada' });
  }, [navigation]);

  // fecha/hora en Date para notificación (30 min antes del turno)
  const reminderDate = useMemo(() => {
    try {
      if (!fecha || !hora) return null;
      const [y, m, d] = fecha.split('-').map(Number);
      const [hh, mm] = hora.split(':').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
      // 30 min antes
      dt.setMinutes(dt.getMinutes() - 30);
      return dt;
    } catch {
      return null;
    }
  }, [fecha, hora]);

  // programa recordatorio 1 vez al montar
  useEffect(() => {
    let mounted = true;
    (async () => {
      const title = '¡Tu reserva es hoy!';
      const body =
        complejoName && hora
          ? `Tenés turno en ${complejoName} a las ${hora}.`
          : 'Tenés un turno pronto.';
      const id = await scheduleReservationReminder({
        title,
        body,
        when: reminderDate || undefined,
      });
      if (mounted) {
        setReminderId(id);
        setReminderDone(!!id);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [reminderDate, complejoName, hora]);

  const onOpenPdf = async () => {
    try {
      setPdfBusy(true);
      const displayUser = user?.email || user?.uid || 'Usuario';
      const priceLabel =
        Number.isFinite(chargedAmount) ? `$${Number(chargedAmount).toLocaleString('es-AR')}` : '';

      await generateReservationPdf({
        // Encabezado
        title: 'Comprobante de Reserva',
        // Datos que ya usaba tu plantilla
        complejo: {
          name: complejoName || 'Complejo',
          address: complejoAddress || '',
        },
        booking: {
          id: reservaId || '',
          fecha,
          hora,
          tipo,
          pagado: paidFull ? 'Total' : 'Seña',
          monto: priceLabel,
        },
        user: { label: displayUser },
      });
      // generateReservationPdf ya abre diálogo de guardar/compartir
    } catch (e) {
      Alert.alert('PDF', String(e?.message || e));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <View style={s.wrap}>
      <View style={s.card}>
        <View style={s.row}>
          <Ionicons name="checkmark-circle" size={28} color="#2aa26d" />
          <Text style={s.title}>¡Reserva confirmada!</Text>
        </View>

        {!!complejoName && <Text style={s.line}>{complejoName}</Text>}
        {!!complejoAddress && <Text style={[s.line, { color: '#555' }]}>{complejoAddress}</Text>}

        <View style={{ height: 8 }} />

        {!!fecha && <Text style={s.item}>• Fecha: {formatFecha(fecha)}</Text>}
        {!!hora && <Text style={s.item}>• Hora: {hora} hs</Text>}
        {!!tipo && <Text style={s.item}>• Cancha de: {tipo}</Text>}
        {Number.isFinite(chargedAmount) && (
          <Text style={s.item}>
            • Importe cobrado: <Text style={s.bold}>
              ${Number(chargedAmount).toLocaleString('es-AR')}
            </Text> {paidFull ? '(total)' : '(seña)'}
          </Text>
        )}

        <View style={{ height: 12 }} />

        <View style={s.pillRow}>
          <Ionicons
            name={reminderDone ? 'notifications' : 'notifications-off'}
            size={16}
            color={reminderDone ? '#2aa26d' : '#999'}
          />
          <Text style={[s.pill, reminderDone ? s.pillOk : s.pillMuted]}>
            {reminderDone
              ? 'Recordatorio programado 30 min antes'
              : 'No se pudo programar recordatorio'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onOpenPdf}
          style={[s.btn, pdfBusy && { opacity: 0.6 }]}
          activeOpacity={0.85}
          disabled={pdfBusy}
        >
          {pdfBusy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btnTxt}>Guardar / Compartir PDF</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.popToTop?.() || navigation.navigate('Home')}
          style={[s.linkBtn]}
        >
          <Text style={s.linkTxt}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, backgroundColor: '#f6f8fa' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '900', color: '#111' },
  line: { marginTop: 6, color: '#111', fontWeight: '700' },
  item: { marginTop: 6, color: '#333' },
  bold: { fontWeight: '800' },

  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    fontWeight: '800',
  },
  pillOk: { backgroundColor: '#eefaf5', color: '#2aa26d' },
  pillMuted: { backgroundColor: '#f2f2f2', color: '#777' },

  btn: {
    marginTop: 16,
    backgroundColor: '#0a7',
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
  },
  btnTxt: { color: '#fff', fontWeight: '900' },

  linkBtn: { marginTop: 10, alignItems: 'center' },
  linkTxt: { color: '#0a7', fontWeight: '800' },
});
