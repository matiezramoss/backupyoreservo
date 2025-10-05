// src/isUser/screens/MyBookingsScreen.js
import {
  collectionGroup,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../services/firebase';
import { MP_BASE_URL } from '../../services/mp';
import { cancelarReserva, ESTADOS_ACTIVOS } from '../../services/reservas';

// Mis reservas: mostramos solo activas (pending/confirmada).
// Al cancelar, pasan a 'cancelada' y desaparecen automáticamente del listado.
const ACCENT = '#0a7';

export default function MyBookingsScreen() {
  const [loading, setLoading] = useState(true);
  const [reservas, setReservas] = useState([]);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    // Collection Group sobre todas las subcolecciones 'reservas' bajo 'complejos/*'
    // Filtramos por userId y por estados activos, ordenamos por fecha/hora
    const qref = query(
      collectionGroup(db, 'reservas'),
      where('userId', '==', uid),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('fecha', 'desc'),
      orderBy('hora', 'asc')
    );

    const unsub = onSnapshot(
      qref,
      (snap) => {
        // Mapear docs y derivar complexId desde la ruta:
        // path típico: complejos/{complexId}/reservas/{reservaId}
        const rows = snap.docs.map((d) => {
          const path = d.ref.path.split('/'); // ["complejos", "{complexId}", "reservas", "{reservaId}"]
          const complexId = path[1] || '';
          return { id: d.id, complexId, ...d.data() };
        });
        setReservas(rows);
        setLoading(false);
      },
      () => setLoading(false)
    );

    return unsub;
  }, []);

  const onCancel = (it) => {
    Alert.alert(
      'Cancelar reserva',
      'Si cancelás tu reserva, el pago NO será reembolsado.\n\n¿Querés continuar?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              // Usamos tu helper que marca 'cancelada' (y libera el cupo por quedar fuera de ESTADOS_ACTIVOS)
              await cancelarReserva({ complejoId: it.complexId, reservaId: it.id });
              // No hace falta remover a mano: el snapshot con 'in' ya no la traerá.
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            }
          },
        },
      ]
    );
  };

  const openPdf = async (it) => {
    try {
      // Mostramos PDF solo si confirmada y tenemos algún identificador
      const paymentId = it.paymentId || it.payment_id || null;
      const externalRef = it.external_reference || it.externalRef || null;

      let url = null;
      if (paymentId) {
        url = `${MP_BASE_URL}/mp/receipt/pdf?payment_id=${encodeURIComponent(paymentId)}`;
      } else if (externalRef) {
        url = `${MP_BASE_URL}/mp/receipt/pdf?external_reference=${encodeURIComponent(externalRef)}`;
      }

      if (!url) {
        Alert.alert('Comprobante', 'No encontramos datos del pago para generar el comprobante.');
        return;
      }
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert('Comprobante', String(e?.message || e));
    }
  };

  const renderItem = ({ item }) => {
    const { fecha, hora, tipo } = item;
    const nombre = item.fullName || item.nombre || item.displayName || 'Sin nombre';
    const estado = (item.estado || '').toUpperCase();

    const isConfirmed =
      String(item.estado || '').toLowerCase() === 'confirmada' ||
      item.approved === true;

    const hasPaymentKey = !!(item.paymentId || item.payment_id || item.external_reference || item.externalRef);

    return (
      <View style={s.card}>
        <Text style={s.title} numberOfLines={1}>
          {item.name || 'Reserva'} {/* por si guardás name del complejo en el doc */}
        </Text>

        <Text style={s.detail}>
          {fecha} {hora} — F{tipo}
        </Text>
        {!!nombre && <Text style={s.detail}>A nombre de: {nombre}</Text>}

        <View style={[s.badge, s.badgeDefault]}>
          <Text style={s.badgeTxt}>{estado}</Text>
        </View>

        {/* Botón PDF solo si está confirmada y hay identificadores de pago */}
        {isConfirmed && hasPaymentKey && (
          <TouchableOpacity onPress={() => openPdf(item)} style={s.pdfBtn} activeOpacity={0.9}>
            <Text style={s.pdfBtnText}>🧾 Ver comprobante (PDF)</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={() => onCancel(item)} style={s.cancelBtn} activeOpacity={0.9}>
          <Text style={s.cancelBtnText}>Cancelar</Text>
        </TouchableOpacity>

        <Text style={s.note}>
          Al cancelar no hay reembolso del pago realizado.
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={{ color: '#666' }}>Cargando tus reservas…</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={reservas}
      keyExtractor={(it) => it.id}
      renderItem={renderItem}
      contentContainerStyle={{ padding: 16 }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListEmptyComponent={
        <Text style={{ textAlign: 'center', color: '#666', marginTop: 40 }}>
          No tenés reservas activas por ahora.
        </Text>
      }
    />
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 6, color: '#111' },
  detail: { color: '#555', marginBottom: 4 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, marginTop: 6 },
  badgeDefault: { backgroundColor: '#eef' },
  badgeTxt: { fontWeight: '900', color: '#111' },

  pdfBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: ACCENT,
    backgroundColor: '#eefaf5',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  pdfBtnText: { color: ACCENT, fontWeight: '800' },

  cancelBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#b00',
    backgroundColor: '#fee',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#b00', fontWeight: '800' },

  note: { marginTop: 8, color: '#b00', fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
