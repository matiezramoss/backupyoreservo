// src/isCheck/screens/CheckHomeScreen.js
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

const colors = {
  pending: '#F5D565',
  approved: '#A7E6B5',
  rejected: '#F4A7A7',
};

function Card({ item, onOpen, onApprove, onReject }) {
  const estado = String(item?.estado || 'pending').toLowerCase();
  const color = colors[estado] || '#eee';

  return (
    <TouchableOpacity onPress={() => onOpen(item)} activeOpacity={0.9} style={[styles.card, { borderLeftColor: color }]}>
      <Text style={styles.title} numberOfLines={1}>
        {item?.complejoName || 'Complejo'} — F{item?.tipo ?? '—'}
      </Text>
      <Text style={styles.sub} numberOfLines={2}>
        {item?.fecha || '—'} · {item?.hora || '—'}{item?.address ? ` · ${item.address}` : ''}
      </Text>
      <Text style={styles.sub}>A pagar: ${Number(item?.monto || 0).toLocaleString('es-AR')}</Text>
      <Text style={styles.sub}>Usuario: {item?.createdByName || '—'}</Text>
      {!!item?.createdByEmail && <Text style={styles.sub}>Email: {item.createdByEmail}</Text>}
      {!!item?.createdByPhone && <Text style={styles.sub}>WhatsApp: {item.createdByPhone}</Text>}

      <View style={[styles.badge, { backgroundColor: color }]}>
        <Text style={styles.badgeTxt}>{estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}</Text>
      </View>

      {estado === 'pending' && (
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => onApprove(item)} style={[styles.btn, { backgroundColor: '#0a7' }]}>
            <Text style={styles.btnTxt}>Aceptar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onReject(item)} style={[styles.btn, { backgroundColor: '#b00020' }]}>
            <Text style={styles.btnTxt}>Rechazar</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function CheckHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    // Solo listamos checks (podés filtrar por 'estado' si querés)
    const q = query(collection(db, 'checks'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, []);

  const onOpen = useCallback((item) => {
    navigation.navigate('CheckDetail', { id: item.id });
  }, [navigation]);

  const mutate = async (it, estado) => {
    try {
      await updateDoc(doc(db, 'checks', it.id), {
        estado,
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });
      // Si querés evitar doble toque, no hace falta nada más: los botones se ocultan porque ya no es 'pending'
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  const onApprove = (it) => mutate(it, 'approved');
  const onReject  = (it) => mutate(it, 'rejected');

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={{ marginTop: 8 }}>Cargando…</Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(it) => it.id}
          renderItem={({ item }) => (
            <Card item={item} onOpen={onOpen} onApprove={onApprove} onReject={onReject} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ fontWeight: '800' }}>Sin solicitudes</Text>
              <Text style={{ color: '#666', marginTop: 6 }}>
                Cuando un usuario marque Ya aboné, la verás acá.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    borderWidth: 1, borderColor: '#eee', borderLeftWidth: 6,
    borderRadius: 12, padding: 12, backgroundColor: '#fff',
  },
  title: { fontWeight: '900', fontSize: 15, color: '#111' },
  sub: { color: '#555', marginTop: 2 },
  badge: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  badgeTxt: { fontWeight: '900', color: '#222', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '900' },
});
