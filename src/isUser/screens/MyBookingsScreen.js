// src/isUser/screens/MyBookingsScreen.js
import { collection, collectionGroup, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

function SectionTitle({ children }) {
  return <Text style={{ fontSize: 16, fontWeight: '900', marginBottom: 8, marginTop: 12 }}>{children}</Text>;
}

function Row({ title, subtitle, badge, badgeColor }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {!!badge && (
        <View style={[styles.badge, { backgroundColor: badgeColor || '#eee' }]}>
          <Text style={styles.badgeTxt}>{badge}</Text>
        </View>
      )}
    </View>
  );
}

export default function MyBookingsScreen() {
  const { user } = useAuth();
  const [loadingRes, setLoadingRes] = useState(true);
  const [loadingChk, setLoadingChk] = useState(true);
  const [reservas, setReservas] = useState([]); // confirmadas reales
  const [checks, setChecks] = useState([]);     // solicitudes por transferencia

  // 🔎 Reservas reales del usuario (en todas las canchas) usando collectionGroup
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collectionGroup(db, 'reservas'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setReservas(rows);
      setLoadingRes(false);
    }, () => setLoadingRes(false));
    return unsub;
  }, [user?.uid]);

  // 🔎 Checks del usuario (pendientes / aprobados / rechazados)
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, 'checks'),
      where('createdBy', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setChecks(rows);
      setLoadingChk(false);
    }, () => setLoadingChk(false));
    return unsub;
  }, [user?.uid]);

  const pendingColor  = '#F5D565'; // amarillo suave
  const approvedColor = '#A7E6B5'; // verde suave
  const rejectedColor = '#F4A7A7'; // rojo suave

  const renderReserva = ({ item }) => {
    const estado = String(item?.estado || '').toLowerCase();
    let badge = '—', color = '#eee';
    if (estado === 'confirmada' || estado === 'approved') { badge = 'CONFIRMADA'; color = approvedColor; }
    else if (estado === 'pending' || estado === 'pendiente') { badge = 'PENDIENTE'; color = pendingColor; }
    else if (estado === 'cancelada' || estado === 'rejected') { badge = 'CANCELADA'; color = rejectedColor; }

    const title = `${item?.complejoNombre || item?.complejoName || 'Reserva'} — F${item?.tipo ?? '—'}`;
    const subtitle = `${item?.fecha || '—'} · ${item?.hora || '—'}  ${item?.address ? `· ${item.address}` : ''}`;
    return <Row title={title} subtitle={subtitle} badge={badge} badgeColor={color} />;
  };

  const renderCheck = ({ item }) => {
    const estado = String(item?.estado || '').toLowerCase();
    let badge = 'PENDIENTE', color = pendingColor;
    if (estado === 'approved') { badge = 'CONFIRMADA'; color = approvedColor; }
    if (estado === 'rejected') { badge = 'CANCELADA'; color = rejectedColor; }

    const title = `${item?.complejoName || 'Solicitud'} — F${item?.tipo ?? '—'}`;
    const subtitle = `${item?.fecha || '—'} · ${item?.hora || '—'} · ${item?.address || ''}\n` +
      `A pagar: $${Number(item?.monto || 0).toLocaleString('es-AR')}`;
    return <Row title={title} subtitle={subtitle} badge={badge} badgeColor={color} />;
  };

  const emptyBoth = !loadingRes && !loadingChk && reservas.length === 0 && checks.length === 0;

  return (
    <View style={{ flex: 1, padding: 12, backgroundColor: '#fff' }}>
      {(loadingRes || loadingChk) && (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={{ marginTop: 8 }}>Cargando…</Text>
        </View>
      )}

      {!loadingRes && reservas.length > 0 && (
        <>
          <SectionTitle>Reservas confirmadas</SectionTitle>
          <FlatList
            data={reservas}
            keyExtractor={(it) => it.id}
            renderItem={renderReserva}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          />
        </>
      )}

      {!loadingChk && checks.length > 0 && (
        <>
          <SectionTitle>Solicitudes por transferencia</SectionTitle>
          <FlatList
            data={checks}
            keyExtractor={(it) => it.id}
            renderItem={renderCheck}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          />
        </>
      )}

      {emptyBoth && (
        <View style={styles.center}>
          <Text style={{ fontWeight: '800' }}>Todavía no tenés reservas</Text>
          <Text style={{ color: '#666', marginTop: 6 }}>Cuando hagas una seña o pago, la vas a ver acá.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: {
    padding: 12, borderWidth: 1, borderColor: '#eee', borderRadius: 12, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  title: { fontSize: 15, fontWeight: '900', color: '#111' },
  subtitle: { color: '#555', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'center' },
  badgeTxt: { fontWeight: '900', color: '#222', fontSize: 12 },
});
