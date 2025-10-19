// src/isCheck/screens/CheckDetailScreen.js
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

export default function CheckDetailScreen({ route, navigation }) {
  const { user } = useAuth();
  const { id } = route?.params || {};
  const [it, setIt] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    const ref = doc(db, 'checks', id);
    const unsub = onSnapshot(ref, (snap) => {
      setIt({ id: snap.id, ...snap.data() });
    });
    return unsub;
  }, [id]);

  const estado = String(it?.estado || 'pending');
  const isPending = estado === 'pending';
  const isApproved = estado === 'approved';
  const isRejected = estado === 'rejected';

  const color =
    isApproved ? '#0a7' : isRejected ? '#b00020' : '#915f00';

  const reservarConfirmada = async () => {
    if (!it?.complejoId || !it?.fecha || !it?.hora || !it?.tipo || !it?.userId) {
      Alert.alert('Faltan datos', 'La solicitud no tiene campos mínimos para generar la reserva.');
      return;
    }
    setBusy(true);
    try {
      // 1) Crear la reserva confirmada en el complejo (cumple tus rules)
      const reservasCol = collection(db, 'complejos', String(it.complejoId), 'reservas');
      await addDoc(reservasCol, {
        key: `${it.fecha}|${it.tipo}|${it.hora}`,
        fecha: String(it.fecha),
        hora: String(it.hora),
        tipo: isNaN(Number(it.tipo)) ? String(it.tipo) : Number(it.tipo),
        userId: String(it.userId),
        // datos visibles
        displayName: it.userName || it.displayName || '',
        telefono: it.phone || it.userPhone || '',
        email: it.userEmail || it.email || '',
        complejoNombre: it.complejoName || '',
        price: it.price || null,
        priceNum: it.priceNum || null,

        // estado / auditoría
        estado: 'confirmada',
        createdAt: serverTimestamp(),
        createdBy: user?.uid || 'check',
        channel: 'check',
        updatedAt: serverTimestamp(),
      });

      // 2) Marcar la solicitud como aprobada
      await updateDoc(doc(db, 'checks', id), {
        estado: 'approved',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });

      Alert.alert('OK', 'Reserva creada y solicitud aprobada.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const rechazar = async () => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'checks', id), {
        estado: 'rejected',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });
      Alert.alert('OK', 'Solicitud rechazada.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#fff' }} contentContainerStyle={{ padding: 16 }}>
      {!it ? (
        <Text>Cargando…</Text>
      ) : (
        <View>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>
            {it.userName || it.displayName || '—'}
          </Text>
          <Text style={{ marginTop: 6, color: '#333' }}>
            {it.complejoName || it.complejoId} • {it.tipo} • {it.fecha} • {it.hora}
          </Text>

          {!!it.userPhone && (
            <Text style={{ marginTop: 6, color: '#333' }}>Tel.: {it.userPhone}</Text>
          )}
          {!!it.userEmail && (
            <Text style={{ marginTop: 2, color: '#333' }}>{it.userEmail}</Text>
          )}
          {!!it.monto && (
            <Text style={{ marginTop: 8, color: '#333', fontWeight: '700' }}>
              Monto informado: ${Number(it.monto).toLocaleString('es-AR')}
            </Text>
          )}

          <Text style={{ marginTop: 14, fontWeight: '800', color }}>
            Estado: {isPending ? 'Pendiente' : isApproved ? 'Aprobada' : 'Rechazada'}
          </Text>

          {/* Botones: se ocultan cuando deja de ser 'pending' */}
          {isPending ? (
            <View style={{ marginTop: 20, gap: 10 }}>
              <TouchableOpacity
                onPress={reservarConfirmada}
                disabled={busy}
                style={{
                  backgroundColor: '#0a7',
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>Aprobar y crear reserva</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={rechazar}
                disabled={busy}
                style={{
                  backgroundColor: '#b00020',
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>Rechazar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ marginTop: 16 }}>
              <Text style={{ color }}>
                {isApproved
                  ? 'Esta solicitud ya fue aprobada. Los botones se deshabilitaron para evitar duplicados.'
                  : 'Esta solicitud fue rechazada.'}
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}
