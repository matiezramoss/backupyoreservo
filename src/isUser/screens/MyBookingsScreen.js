// src/isUser/screens/MyBookingsScreen.js
import { collection, collectionGroup, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

function SectionTitle({ children }) {
  return (
    <Text style={{ fontSize: 16, fontWeight: '900', marginBottom: 8, marginTop: 12 }}>
      {children}
    </Text>
  );
}

function Row({ title, subtitle, badge, badgeColor }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle} numberOfLines={3}>{subtitle}</Text>}
      </View>
      {!!badge && (
        <View style={[styles.badge, { backgroundColor: badgeColor || '#eee' }]}>
          <Text style={styles.badgeTxt}>{badge}</Text>
        </View>
      )}
    </View>
  );
}

// ---------- helpers ----------
const fmtMonto = (n) => `$${Number(n || 0).toLocaleString('es-AR')}`;

const fechaDDMMYYYY = (raw) => {
  if (!raw) return '—';
  try {
    const d = new Date(raw);
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const año = d.getFullYear();
    return `${dia}/${mes}/${año}`;
  } catch {
    return String(raw);
  }
};

// cálculo del “monto a pagar” según modalidad y regla de comisión:
// comisión = max(8% del total, $3000)
// - seña: 20% del total + comisión
// - total: total + comisión
function computeMontoToPay(item) {
  const total = Number(item?.breakdown?.totalCancha || item?.priceNum || 0);
  if (!total || Number.isNaN(total)) return 0;

  const comisionPct = 0.08;
  const comision = Math.max(Math.round(total * comisionPct), 3000);

  const modalidad = String(item?.breakdown?.modalidad || item?.modalidad || '').toLowerCase();
  if (modalidad === 'senia' || modalidad === 'seña' || modalidad === 'deposit') {
    const senia = Math.round(total * 0.20);
    return senia + comision;
  }
  return Math.round(total) + comision;
}

export default function MyBookingsScreen() {
  const { user, initializing } = useAuth();
  const [loadingRes, setLoadingRes] = useState(true);
  const [loadingChk, setLoadingChk] = useState(true);
  const [reservas, setReservas] = useState([]); // confirmadas reales
  const [checks, setChecks] = useState([]);     // solicitudes por transferencia

  const unsubResRef = useRef(null);
  const unsubChkRef = useRef(null);

  const ready = !!user?.uid && !initializing;

  // === RESERVAS (collectionGroup) ===
  useEffect(() => {
    if (unsubResRef.current) {
      try { unsubResRef.current(); } catch {}
      unsubResRef.current = null;
    }

    if (!ready) {
      setLoadingRes(true);
      setReservas([]);
      return;
    }

    try {
      const qref = query(
        collectionGroup(db, 'reservas'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );

      const unsub = onSnapshot(
        qref,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setReservas(rows);
          setLoadingRes(false);
        },
        () => setLoadingRes(false)
      );

      unsubResRef.current = unsub;
    } catch {
      setLoadingRes(false);
    }

    return () => {
      if (unsubResRef.current) {
        try { unsubResRef.current(); } catch {}
        unsubResRef.current = null;
      }
    };
  }, [ready, user?.uid]);

  // === CHECKS (colección checks del usuario) ===
  useEffect(() => {
    if (unsubChkRef.current) {
      try { unsubChkRef.current(); } catch {}
      unsubChkRef.current = null;
    }

    if (!ready) {
      setLoadingChk(true);
      setChecks([]);
      return;
    }

    try {
      const qref = query(
        collection(db, 'checks'),
        where('createdBy', '==', user.uid),
        orderBy('createdAt', 'desc')
      );

      const unsub = onSnapshot(
        qref,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setChecks(rows);
          setLoadingChk(false);
        },
        () => setLoadingChk(false)
      );

      unsubChkRef.current = unsub;
    } catch {
      setLoadingChk(false);
    }

    return () => {
      if (unsubChkRef.current) {
        try { unsubChkRef.current(); } catch {}
        unsubChkRef.current = null;
      }
    };
  }, [ready, user?.uid]);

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
    const subtitle = [
      item?.address || '—',
      `${fechaDDMMYYYY(item?.fecha)} · ${item?.hora || '—'}`
    ].join('\n');

    return <Row title={title} subtitle={subtitle} badge={badge} badgeColor={color} />;
  };

  const renderCheck = ({ item }) => {
    const estado = String(item?.estado || '').toLowerCase();
    let badge = 'PENDIENTE', color = pendingColor;
    if (estado === 'approved') { badge = 'CONFIRMADA'; color = approvedColor; }
    if (estado === 'rejected') { badge = 'CANCELADA'; color = rejectedColor; }

    const title = `${item?.complejoName || 'Solicitud'} — F${item?.tipo ?? '—'}`;
    const montoToPay = computeMontoToPay(item);

    const subtitle = [
      item?.address || '—',
      `${fechaDDMMYYYY(item?.fecha)} · ${item?.hora || '—'}`,
      `A pagar: ${fmtMonto(montoToPay)}`
    ].join('\n');

    return <Row title={title} subtitle={subtitle} badge={badge} badgeColor={color} />;
  };

  const emptyBoth = useMemo(
    () => !loadingRes && !loadingChk && reservas.length === 0 && checks.length === 0,
    [loadingRes, loadingChk, reservas.length, checks.length]
  );

  // Loader inicial (auth o queries)
  if (!ready || loadingRes || loadingChk) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 12, backgroundColor: '#fff' }}>
      {reservas.length > 0 && (
        <>
          <SectionTitle>Reservas confirmadas</SectionTitle>
          <FlatList
            data={reservas}
            keyExtractor={(it) => it.id}
            renderItem={renderReserva}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            contentContainerStyle={{ paddingBottom: Platform.select({ ios: 24, android: 32 }) }}
            onEndReachedThreshold={0.4}
          />
        </>
      )}

      {checks.length > 0 && (
        <>
          <SectionTitle>Solicitudes por transferencia</SectionTitle>
          <FlatList
            data={checks}
            keyExtractor={(it) => it.id}
            renderItem={renderCheck}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            contentContainerStyle={{ paddingBottom: Platform.select({ ios: 24, android: 32 }) }}
            onEndReachedThreshold={0.4}
          />
        </>
      )}

      {emptyBoth && (
        <View style={styles.center}>
          <Text style={{ fontWeight: '800' }}>Todavía no tenés reservas</Text>
          <Text style={{ color: '#666', marginTop: 6 }}>
            Cuando hagas una seña o pago, la vas a ver acá.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  row: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: { fontSize: 15, fontWeight: '900', color: '#111' },
  subtitle: { color: '#555', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'center' },
  badgeTxt: { fontWeight: '900', color: '#222', fontSize: 12 },
});
