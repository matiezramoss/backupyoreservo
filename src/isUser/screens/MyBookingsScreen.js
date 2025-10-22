// src/isUser/screens/MyBookingsScreen.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, collectionGroup, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

function SectionTitle({ children }) {
  return (
    <Text style={{ fontSize: 16, fontWeight: '900', marginBottom: 8, marginTop: 12 }}>
      {children}
    </Text>
  );
}

function Row({ title, subtitle, badge, badgeColor, onClose }) {
  return (
    <View style={styles.rowContainer}>
      {/* botón cerrar */}
      {!!onClose && (
        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
          <Text style={styles.closeTxt}>×</Text>
        </Pressable>
      )}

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
    </View>
  );
}

// ---------- helpers ----------
const fmtMonto = (n) => `$${Number(n || 0).toLocaleString('es-AR')}`;

const fechaDDMMYYYY = (raw) => {
  if (!raw) return '—';
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-');
    return `${d}/${m}/${y}`;
  }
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
  const total = Number(item?.breakdown?.totalCancha || item?.priceNum || item?.price || 0);
  if (!total || Number.isNaN(total)) return 0;

  const comision = Math.max(Math.round(total * 0.08), 3000);

  const modalidad = String(item?.breakdown?.modalidad || item?.modalidad || '').toLowerCase();
  if (modalidad === 'senia' || modalidad === 'seña' || modalidad === 'deposit') {
    const senia = Math.round(total * 0.20);
    return senia + comision;
  }
  return Math.round(total) + comision;
}

// normaliza createdAt a milisegundos (para ordenar)
const getCreatedAtMs = (it) => {
  const ca = it?.createdAt;
  if (ca?.toDate?.()) return ca.toDate().getTime();
  if (typeof ca === 'number') return ca;
  if (typeof ca === 'string') {
    const t = Date.parse(ca);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
};

const HIDDEN_KEY = '@mybookings.hidden.ids';

export default function MyBookingsScreen() {
  const { user, initializing } = useAuth();
  const [loadingRes, setLoadingRes] = useState(true);
  const [loadingChk, setLoadingChk] = useState(true);
  const [reservas, setReservas] = useState([]); // confirmadas reales
  const [checks, setChecks] = useState([]);     // solicitudes por transferencia

  const [hiddenIds, setHiddenIds] = useState(new Set());

  const unsubResRef = useRef(null);
  const unsubChkRef = useRef(null);

  const ready = !!user?.uid && !initializing;

  // cargar ocultos desde storage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HIDDEN_KEY);
        if (raw) setHiddenIds(new Set(JSON.parse(raw)));
      } catch {}
    })();
  }, []);

  const hideCard = async (_k) => {
    const next = new Set(hiddenIds);
    next.add(_k);
    setHiddenIds(next);
    try { await AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify([...next])); } catch {}
  };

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

  // 🔁 Unificamos en una sola lista normalizada
  const combinedRaw = useMemo(() => {
    const resMapped = (reservas || []).map((r) => {
      const estadoRaw = String(r?.estado || '').toLowerCase();
      const estado =
        estadoRaw === 'confirmada' || estadoRaw === 'approved' ? 'approved' :
        estadoRaw === 'cancelada' || estadoRaw === 'rejected' ? 'rejected' :
        'pending';

      const tipoTxt = r?.tipo != null ? `F${r.tipo}` : 'F—';
      const title = `${r?.complejoNombre || r?.complejoName || 'Reserva'} — ${tipoTxt}`;

      const subtitleLines = [
        r?.address || '—',
        `${fechaDDMMYYYY(r?.fecha)} · ${r?.hora || '—'}`,
      ];

      const paid = Number(r?.pago?.amount_total || r?.pago?.amount || 0);
      if (paid > 0) {
        subtitleLines.push(`Pagado: ${fmtMonto(paid)}`);
      } else {
        const toPay = computeMontoToPay(r);
        if (toPay > 0) subtitleLines.push(`A pagar: ${fmtMonto(toPay)}`);
      }

      return {
        _k: `res_${r.id}`,
        kind: 'reserva',
        createdAtMs: getCreatedAtMs(r),
        estado,
        title,
        subtitle: subtitleLines.join('\n'),
      };
    });

    const chkMapped = (checks || []).map((c) => {
      const estadoRaw = String(c?.estado || '').toLowerCase();
      const estado =
        estadoRaw === 'approved' ? 'approved' :
        estadoRaw === 'rejected' ? 'rejected' :
        'pending';

      const tipoTxt = c?.tipo != null ? `F${c.tipo}` : 'F—';
      const title = `${c?.complejoName || 'Solicitud'} — ${tipoTxt}`;

      const montoToPay = computeMontoToPay(c);
      const isApproved = estado === 'approved';
      const lastLine = isApproved ? `Pagado: ${fmtMonto(montoToPay || c?.monto)}` : `A pagar: ${fmtMonto(montoToPay)}`;

      const subtitle = [
        c?.address || '—',
        `${fechaDDMMYYYY(c?.fecha)} · ${c?.hora || '—'}`,
        lastLine,
      ].join('\n');

      return {
        _k: `chk_${c.id}`,
        kind: 'check',
        createdAtMs: getCreatedAtMs(c),
        estado,
        title,
        subtitle,
      };
    });

    // ordenado por createdAt desc
    const all = [...resMapped, ...chkMapped].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return all;
  }, [reservas, checks]);

  // aplico ocultos locales
  const combined = useMemo(
    () => combinedRaw.filter((x) => !hiddenIds.has(x._k)),
    [combinedRaw, hiddenIds]
  );

  const emptyAll = useMemo(
    () => !loadingRes && !loadingChk && combined.length === 0,
    [loadingRes, loadingChk, combined.length]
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

  const renderUnified = ({ item }) => {
    const estado = item.estado; // 'pending' | 'approved' | 'rejected'
    let badge = '—', color = '#eee';
    if (estado === 'approved') { badge = 'CONFIRMADA'; color = approvedColor; }
    else if (estado === 'pending') { badge = 'PENDIENTE'; color = pendingColor; }
    else if (estado === 'rejected') { badge = 'CANCELADA'; color = rejectedColor; }

    return (
      <Row
        title={item.title}
        subtitle={item.subtitle}
        badge={badge}
        badgeColor={color}
        onClose={() => hideCard(item._k)}
      />
    );
  };

  return (
    <View style={{ flex: 1, padding: 12, backgroundColor: '#fff' }}>
      <SectionTitle>Mis reservas</SectionTitle>

      <FlatList
        data={combined}
        keyExtractor={(it) => it._k}
        renderItem={renderUnified}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        contentContainerStyle={{ paddingBottom: Platform.select({ ios: 24, android: 32 }) }}
        onEndReachedThreshold={0.4}
      />

      {emptyAll && (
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

  rowContainer: {
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    right: 8,
    top: 4,
    zIndex: 2,
    padding: 6,
  },
  closeTxt: {
    fontSize: 18,
    fontWeight: '900',
    color: '#b00020',
  },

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
