// src/isOwner/screens/OwnerLiquidacionesScreen.js
import {
    collection, doc, getDoc, onSnapshot, orderBy, query, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, db } from '../../services/firebase';

// Helpers
const pad2 = (n) => String(n).padStart(2, '0');
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

async function resolveComplexIdFromUser() {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const u = snap.data() || {};
  // Owner o Admin puede tener adminOf
  if (Array.isArray(u.adminOf) && u.adminOf.length > 0) return String(u.adminOf[0]);
  return null;
}

export default function OwnerLiquidacionesScreen({ route }) {
  const complexIdParam = route?.params?.complexId || null;

  const [complejoId, setComplejoId] = useState(complexIdParam);
  const [resolving, setResolving] = useState(!complexIdParam);
  const [complejo, setComplejo] = useState(null);

  const [cbu, setCbu] = useState('');
  const [alias, setAlias] = useState('');
  const [fecha, setFecha] = useState(todayISO());

  const [loadingPagos, setLoadingPagos] = useState(true);
  const [pagos, setPagos] = useState([]);

  // Resolver complejo si no llega por params
  useEffect(() => {
    if (complejoId) return;
    let alive = true;
    (async () => {
      setResolving(true);
      const id = await resolveComplexIdFromUser();
      if (!alive) return;
      setComplejoId(id);
      setResolving(false);
    })();
    return () => { alive = false; };
  }, [complejoId]);

  // Cargar datos del complejo + CBU/Alias
  useEffect(() => {
    if (!complejoId) return;
    const ref = doc(db, 'complejos', String(complejoId));
    const off = onSnapshot(ref, (snap) => {
      if (!snap.exists()) { setComplejo(null); return; }
      const data = { id: snap.id, ...snap.data() };
      setComplejo(data);
      setCbu(String(data.bankCbu || data.cbu || ''));
      setAlias(String(data.bankAlias || data.alias || ''));
    });
    return () => off?.();
  }, [complejoId]);

  // Stream de pagos del día
  useEffect(() => {
    if (!complejoId || !fecha) return;
    setLoadingPagos(true);
    const col = collection(db, 'complejos', String(complejoId), 'pagos');
    const qy = query(col, where('fecha', '==', fecha), orderBy('hora', 'asc'));
    const off = onSnapshot(qy, (sn) => {
      const rows = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPagos(rows);
      setLoadingPagos(false);
    }, () => setLoadingPagos(false));
    return () => off?.();
  }, [complejoId, fecha]);

  // Guardar CBU/Alias en el doc del complejo
  const onSaveBank = async () => {
    try {
      if (!complejoId) throw new Error('Falta ID de complejo');
      const ref = doc(db, 'complejos', String(complejoId));
      await setDoc(ref, {
        bankCbu: cbu.trim(),
        bankAlias: alias.trim(),
      }, { merge: true });
      Alert.alert('Guardado', 'Datos bancarios actualizados.');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  // Toggle liquidado
  const toggleLiquidado = async (pago) => {
    try {
      const ref = doc(db, 'complejos', String(complejoId), 'pagos', String(pago.id));
      await updateDoc(ref, { liquidado: !Boolean(pago.liquidado) });
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  // Totales
  const stats = useMemo(() => {
    let senas = 0, totalSenas = 0;
    let totales = 0, totalTotales = 0;
    for (const p of pagos) {
      if (p.estado !== 'aprobado') continue;
      const monto = Number(p.monto) || 0;
      if (p.payFull === true) { totales += 1; totalTotales += monto; }
      else { senas += 1; totalSenas += monto; }
    }
    const granTotal = totalSenas + totalTotales;
    return { senas, totalSenas, totales, totalTotales, granTotal };
  }, [pagos]);

  if (resolving) {
    return (
      <View style={s.center}><ActivityIndicator /><Text style={s.muted}>Cargando…</Text></View>
    );
  }
  if (!complejoId) {
    return (
      <View style={s.center}><Text style={s.err}>Este usuario no administra ningún complejo.</Text></View>
    );
  }

  return (
    <View style={s.wrap}>
      <Text style={s.h1}>Liquidaciones</Text>
      <Text style={s.muted}>{complejo?.name || complejo?.nombre || 'Complejo'} (ID: {complejoId})</Text>

      {/* Datos bancarios */}
      <View style={s.card}>
        <Text style={s.h2}>Datos bancarios del complejo</Text>
        <TextInput
          value={cbu}
          onChangeText={setCbu}
          placeholder="CBU"
          style={s.input}
        />
        <TextInput
          value={alias}
          onChangeText={setAlias}
          placeholder="Alias (opcional)"
          style={s.input}
        />
        <TouchableOpacity onPress={onSaveBank} style={s.btnPrimary} activeOpacity={0.9}>
          <Text style={s.btnPrimaryTxt}>Guardar</Text>
        </TouchableOpacity>
      </View>

      {/* Filtros simples */}
      <View style={[s.row, { marginTop: 6 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Fecha</Text>
          <TextInput
            value={fecha}
            onChangeText={setFecha}
            placeholder="YYYY-MM-DD"
            style={s.input}
          />
        </View>
      </View>

      {/* Resumen */}
      <View style={s.summary}>
        <Chip color="#2563eb" label={`Señas: ${stats.senas} — $${stats.totalSenas.toLocaleString('es-AR')}`} />
        <Chip color="#0a7" label={`Totales: ${stats.totales} — $${stats.totalTotales.toLocaleString('es-AR')}`} />
        <Chip color="#111" invert label={`TOTAL: $${stats.granTotal.toLocaleString('es-AR')}`} />
      </View>

      {/* Lista de pagos */}
      <View style={s.card}>
        <Text style={s.h2}>Pagos del día</Text>
        {loadingPagos ? (
          <View style={s.center}><ActivityIndicator /><Text style={s.muted}>Cargando pagos…</Text></View>
        ) : pagos.length === 0 ? (
          <Text style={s.muted}>Sin pagos para esta fecha.</Text>
        ) : (
          <FlatList
            data={pagos}
            keyExtractor={(it) => it.id}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => {
              const aprobado = item.estado === 'aprobado';
              const esTotal = item.payFull === true;
              const monto = Number(item.monto) || 0;
              return (
                <View style={s.rowPago}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.titleLine}>
                      {item.hora || '--:--'} — {esTotal ? 'Pago total' : 'Seña'}
                    </Text>
                    <Text style={s.subtle}>${monto.toLocaleString('es-AR')}</Text>
                    {!!item.reservaId && <Text style={s.subtle}>Reserva: {item.reservaId}</Text>}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <View style={[
                      s.badge,
                      aprobado ? s.badgeOk : s.badgeWarn
                    ]}>
                      <Text style={s.badgeTxt}>{aprobado ? 'APROBADO' : (item.estado || '—').toUpperCase()}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => toggleLiquidado(item)}
                      style={[s.btnTiny, item.liquidado ? s.btnTinyOk : s.btnTinyWarn]}
                      activeOpacity={0.9}
                    >
                      <Text style={[s.btnTinyTxt, item.liquidado ? { color: '#065f46' } : { color: '#7c2d12' }]}>
                        {item.liquidado ? 'Liquidado' : 'No liquidado'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

function Chip({ label, color = '#0a7', invert }) {
  return (
    <View style={[
      s.chip,
      invert
        ? { backgroundColor: '#fff', borderColor: '#ddd' }
        : { backgroundColor: '#eaf7ee', borderColor: '#c7f0e3' }
    ]}>
      <Text style={[
        s.chipTxt,
        invert ? { color: '#111' } : { color }
      ]}>
        {label}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  h1: { fontSize: 20, fontWeight: '900', color: '#111' },
  h2: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 8 },
  label: { fontWeight: '700', color: '#333', marginBottom: 6 },
  input: {
    height: 44, borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    paddingHorizontal: 12, backgroundColor: '#fff', marginBottom: 8,
  },
  row: { flexDirection: 'row', gap: 10 },

  card: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee',
    padding: 12, marginTop: 12,
  },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
    backgroundColor: '#eaf7ee', borderColor: '#c7f0e3',
  },
  chipTxt: { fontWeight: '800' },

  rowPago: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#f4f4f4',
    padding: 10,
  },
  titleLine: { fontWeight: '800', color: '#111' },
  subtle: { color: '#555', fontSize: 12 },

  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
  badgeOk: { backgroundColor: '#e6f7ff' },
  badgeWarn: { backgroundColor: '#fff5e6' },
  badgeTxt: { fontWeight: '900', color: '#111', fontSize: 12 },

  btnPrimary: { backgroundColor: '#0a7', paddingVertical: 10, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  btnPrimaryTxt: { color: '#fff', fontWeight: '900' },

  btnTiny: { marginTop: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  btnTinyOk: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  btnTinyWarn: { backgroundColor: '#fff7ed', borderColor: '#fed7aa' },

  center: { alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  muted: { color: '#666' },
  err: { color: '#b00', fontWeight: '800' },
});
