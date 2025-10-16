// src/isOwner/screens/OwnerLiquidacionDetailScreen.js
import {
    collection,
    doc,
    onSnapshot,
    orderBy,
    query,
    updateDoc,
    where
} from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { db } from '../../services/firebase';

const ACCENT = '#2aa26d';

const toARS = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '—';
  return `$${v.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
};

const labelTipo = (t) => (t ? `F${t}` : '—');

export default function OwnerLiquidacionDetailScreen({ route, navigation }) {
  const { complexId, fecha } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [pagos, setPagos] = useState([]); // reservas confirmadas con pago
  const [dayDoc, setDayDoc] = useState(null);

  // Escucha doc del día (estado pagado/pending + totales si ya existen)
  useEffect(() => {
    if (!complexId || !fecha) return;
    const ref = doc(db, 'liquidaciones', String(complexId), 'days', String(fecha));
    const off = onSnapshot(ref, (snap) => {
      if (snap.exists()) setDayDoc({ id: snap.id, ref, ...snap.data() });
      else setDayDoc({ id: fecha, ref, status: 'pending' });
    });
    return () => off?.();
  }, [complexId, fecha]);

  // Escucha reservas confirmadas del día (y filtra solo las que tienen pago aprobado)
  useEffect(() => {
    if (!complexId || !fecha) return;
    setLoading(true);
    const col = collection(db, 'complejos', String(complexId), 'reservas');
    const qy = query(
      col,
      where('fecha', '==', String(fecha)),
      where('estado', '==', 'confirmada'),
      orderBy('hora', 'asc')
    );
    const off = onSnapshot(
      qy,
      (snap) => {
        const rows = [];
        snap.forEach((d) => {
          const r = { id: d.id, ...d.data() };
          // Consideramos pago aprobado (guardado por tu webhook)
          if (r?.pago && String(r?.pago?.status).toLowerCase() === 'approved') {
            rows.push(r);
          }
        });
        setPagos(rows);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => off?.();
  }, [complexId, fecha]);

  // Cálculos (todo en cliente; el backend ya grabó commission y amount_base_fraction)
  const resumen = useMemo(() => {
    const baseFracSum = pagos.reduce(
      (acc, r) => acc + (Number(r?.pago?.amount_base_fraction) || 0),
      0
    );
    const commissionSum = pagos.reduce(
      (acc, r) => acc + (Number(r?.pago?.commission) || 0),
      0
    );
    const totalCobradoMP = pagos.reduce(
      (acc, r) => acc + (Number(r?.pago?.amount_total ?? r?.pago?.amount) || 0),
      0
    );

    let countFull = 0;
    let countSena = 0;
    pagos.forEach((r) => {
      if (r?.pago?.payFull) countFull += 1;
      else countSena += 1;
    });

    return {
      count: pagos.length,
      countFull,
      countSena,
      baseFracSum,      // 💸 a transferir al complejo (sin tu comisión)
      commissionSum,    // 🧾 tu comisión (1000 c/u) acumulada
      totalCobradoMP,   // 💳 lo que cobró MP (incluye comisión)
    };
  }, [pagos]);

  const marcaPagado = async () => {
    try {
      if (!dayDoc?.ref) {
        Alert.alert('Ups', 'No existe el documento del día para marcar.');
        return;
      }
      await updateDoc(dayDoc.ref, {
        status: 'paid',
        paidAt: new Date(),
        // Persistimos totales por si no estaban:
        total_transferir: Number(resumen.baseFracSum.toFixed(2)),
        total_comision: Number(resumen.commissionSum.toFixed(2)),
        total_mp: Number(resumen.totalCobradoMP.toFixed(2)),
        count_pagos: resumen.count,
        count_full: resumen.countFull,
        count_sena: resumen.countSena,
      });
      Alert.alert('Listo', 'Marcado como pagado.');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  const marcaPendiente = async () => {
    try {
      if (!dayDoc?.ref) return;
      await updateDoc(dayDoc.ref, { status: 'pending', paidAt: null });
    } catch {}
  };

  useEffect(() => {
    navigation.setOptions({
      title: `Liquidación ${fecha}`,
    });
  }, [navigation, fecha]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={ACCENT} />
        <Text style={s.muted}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={s.wrap}>
      {/* Resumen del día */}
      <View style={s.summaryCard}>
        <View style={[s.row, { marginBottom: 8 }]}>
          <Text style={s.h1}>Resumen del día</Text>
          <View
            style={[
              s.badge,
              dayDoc?.status === 'paid' ? s.badgePaid : s.badgePending,
            ]}
          >
            <Text style={s.badgeTxt}>
              {dayDoc?.status === 'paid' ? 'PAGADO' : 'PENDIENTE'}
            </Text>
          </View>
        </View>

        <View style={s.summaryGrid}>
          <Stat label="Pagos" value={String(resumen.count)} />
          <Stat label="Pagos totales" value={String(resumen.countFull)} />
          <Stat label="Pagos con seña" value={String(resumen.countSena)} />
          <Stat label="Comisión (total)" value={toARS(resumen.commissionSum)} />
          <Stat label="Cobrado en MP" value={toARS(resumen.totalCobradoMP)} />
          <Stat label="A transferir" value={toARS(resumen.baseFracSum)} big />
        </View>

        <View style={s.actionsRow}>
          {dayDoc?.status === 'paid' ? (
            <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={marcaPendiente}>
              <Text style={[s.btnTxt, { color: ACCENT }]}>Marcar pendiente</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={marcaPagado}>
              <Text style={s.btnTxt}>Marcar como pagado</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Lista de pagos */}
      <Text style={s.h2}>Pagos del {fecha}</Text>
      {pagos.length === 0 ? (
        <View style={[s.center, { paddingVertical: 24 }]}>
          <Text style={s.muted}>Sin pagos aprobados para este día.</Text>
        </View>
      ) : (
        <FlatList
          data={pagos}
          keyExtractor={(r) => r.id}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item: r }) => {
            const nombre =
              r.fullName ||
              r.nombre ||
              r.displayName ||
              r.clienteNombre ||
              '—';
            const tel = r.telefono || r.phone || '';
            const pay = r.pago || {};
            const modalidad = pay.payFull
              ? 'PAGO TOTAL'
              : `SEÑA ${pay.deposit_pct ?? 30}%`;
            const transf = pay.amount_base_fraction ?? 0; // 💸 al complejo
            const comi = pay.commission ?? 0; // 🧾 tu comisión fija

            return (
              <View style={s.card}>
                <View style={{ width: 70, alignItems: 'center' }}>
                  <Text style={s.hora}>{r.hora}</Text>
                  <Text style={s.fechaSm}>{labelTipo(r.tipo)}</Text>
                </View>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={s.titleLine}>
                    {nombre}
                  </Text>
                  {!!tel && <Text style={s.muted}>{tel}</Text>}
                  <Text style={[s.modality, pay.payFull ? s.modFull : s.modSena]}>
                    {modalidad}
                  </Text>
                </View>
                <View style={s.rightCol}>
                  <Text style={s.moneyMain}>{toARS(transf)}</Text>
                  <Text style={s.mutedXs}>A transferir</Text>
                  <Text style={s.mutedXs}>Comisión: {toARS(comi)}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

function Stat({ label, value, big }) {
  return (
    <View style={[s.stat, big && s.statBig]}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, big && { color: ACCENT }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, paddingBottom: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  mutedXs: { color: '#888', fontSize: 12 },
  h1: { fontSize: 18, fontWeight: '900', color: '#111' },
  h2: { fontSize: 16, fontWeight: '900', color: '#111', marginTop: 8 },

  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgePaid: { backgroundColor: '#e8f7ee' },
  badgePending: { backgroundColor: '#f7f7e8' },
  badgeTxt: { fontWeight: '900', color: '#111' },

  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  stat: {
    width: '48%',
    backgroundColor: '#fafafa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 10,
  },
  statBig: { width: '100%', backgroundColor: '#f6fffb', borderColor: '#d8f1e7' },
  statLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '900', color: '#111' },

  actionsRow: { marginTop: 10, flexDirection: 'row', gap: 8 },
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  btnPrimary: { backgroundColor: ACCENT },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: ACCENT },
  btnTxt: { color: '#fff', fontWeight: '900' },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
  },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111', fontSize: 14, fontWeight: '700' },
  modality: { marginTop: 4, fontSize: 12, fontWeight: '800' },
  modFull: { color: '#0b7' },
  modSena: { color: '#0a58' },

  rightCol: { alignItems: 'flex-end', width: 120 },
  moneyMain: { fontWeight: '900', color: '#111', fontSize: 16 },
});
