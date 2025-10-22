// src/isAdmin/screens/AdminLiquidacionesByDayScreen.js
import { useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { findMyAdminComplejoId } from '../../services/adminScope';
import { db } from '../../services/firebase';

// 📈 victory-native (SIN theme para evitar el crash)
import {
  VictoryAxis,
  VictoryChart,
  VictoryGroup,
  VictoryLine,
  VictoryScatter,
} from 'victory-native';

const currency = (n) =>
  typeof n === 'number'
    ? `$${n.toLocaleString('es-AR')}`
    : '$0';

const screenW = Dimensions.get('window').width;

/**
 * Compatibilidad de fuentes de datos:
 *
 * A) DOC:  complejos/{complexId}/liquidaciones/daily
 *    {
 *      days: {
 *        "YYYY-MM-DD": {
 *          total: number,          // total acreditado ese día (sin tu comisión)
 *          countFull: number,      // cantidad pagos totales
 *          countDeposit: number,   // cantidad pagos con seña
 *          sumFull: number,        // suma $ de pagos totales
 *          sumDeposit: number      // suma $ de señas
 *        },
 *        ...
 *      }
 *    }
 *
 * B) COLECCIÓN: liquidaciones/{complexId}/days/{YYYY-MM-DD}
 *    {
 *      count_total, count_full, count_deposit,
 *      sum_total_charged, sum_commission, sum_base_fraction, sum_net_to_complex, ...
 *    }
 *    → Usamos:
 *      total = sum_net_to_complex
 *      countFull = count_full
 *      countDeposit = count_deposit
 */
export default function AdminLiquidacionesByDayScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  const [complexId, setComplexId] = useState(route?.params?.complexId || null);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [loadingCol, setLoadingCol] = useState(true);

  // Estados internos
  const [daysMapDoc, setDaysMapDoc] = useState({}); // desde el DOC daily
  const [rowsCol, setRowsCol] = useState([]);        // desde la COLECCIÓN days (ya normalizado)

  // Resolver complexId si no vino por params
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!complexId) {
        const fallback = await findMyAdminComplejoId();
        if (alive) setComplexId(fallback || null);
      }
    })();
    return () => { alive = false; };
  }, [complexId]);

  // Suscripción al DOC daily (A)
  useEffect(() => {
    if (!complexId) return;
    setLoadingDoc(true);
    const ref = doc(db, 'complejos', String(complexId), 'liquidaciones', 'daily');
    const off = onSnapshot(
      ref,
      (snap) => {
        const data = snap.data() || {};
        setDaysMapDoc(data.days || {});
        setLoadingDoc(false);
      },
      () => setLoadingDoc(false)
    );
    return off;
  }, [complexId]);

  // Suscripción a la COLECCIÓN days (B)
  useEffect(() => {
    if (!complexId) return;
    setLoadingCol(true);
    const qref = query(
      collection(db, 'liquidaciones', String(complexId), 'days'),
      orderBy('fecha', 'desc')
    );
    const off = onSnapshot(
      qref,
      (snap) => {
        const arr = snap.docs.map((d) => {
          const v = d.data() || {};
          const day = String(v?.fecha || d.id);
          return {
            day,
            total: Number(v?.sum_net_to_complex || 0),
            countFull: Number(v?.count_full || 0),
            countDeposit: Number(v?.count_deposit || 0),
            // opcionales, hoy no los usamos en la UI
            sumFull: Number(v?.sum_full || 0),
            sumDeposit: Number(v?.sum_deposit || 0),
          };
        });
        setRowsCol(arr);
        setLoadingCol(false);
      },
      () => setLoadingCol(false)
    );
    return off;
  }, [complexId]);

  // Normalizar los datos del DOC daily (A) a filas
  const rowsDoc = useMemo(() => {
    const arr = Object.entries(daysMapDoc).map(([day, v]) => ({
      day,
      total: Number(v?.total || 0),
      countFull: Number(v?.countFull || 0),
      countDeposit: Number(v?.countDeposit || 0),
      sumFull: Number(v?.sumFull || 0),
      sumDeposit: Number(v?.sumDeposit || 0),
    }));
    return arr.sort((a, b) => b.day.localeCompare(a.day));
  }, [daysMapDoc]);

  // Fuente efectiva:
  // - Si la colección days (B) trae algo, se usa B (prioridad)
  // - Si no, se usa A (DOC daily)
  const rows = useMemo(() => {
    if (rowsCol && rowsCol.length > 0) return rowsCol;
    return rowsDoc;
  }, [rowsCol, rowsDoc]);

  const loading = loadingCol && loadingDoc;

  // KPIs
  const kpis = useMemo(() => {
    let totalPeriodo = 0;
    let pagosUlt14 = 0;

    const today = new Date();
    const since = new Date(today);
    since.setDate(today.getDate() - 13);
    const sinceStr = since.toISOString().slice(0, 10); // YYYY-MM-DD

    rows.forEach((r) => {
      totalPeriodo += r.total || 0;
      if (r.day >= sinceStr) {
        pagosUlt14 += (r.countFull || 0) + (r.countDeposit || 0);
      }
    });

    return { totalPeriodo, pagosUlt14 };
  }, [rows]);

  // Dataset para gráfico (últimos 16 días máx.)
  const chartData = useMemo(() => {
    const last = rows.slice(0, 16).reverse(); // asc para que el gráfico vaya de izq a der
    return last.map((r) => ({
      x: r.day,               // etiqueta original (YYYY-MM-DD)
      xLabel: r.day.slice(5), // MM-DD
      y: Number(r.total || 0),
    }));
  }, [rows]);

  // ancho del chart para scroll horizontal (60px por día)
  const chartWidth = Math.max(screenW - 32, chartData.length * 60);

  const goDetail = (day) => {
    navigation.navigate('AdminLiquidacionDetail', {
      complexId: complexId,
      date: day,
    });
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text style={s.h1}>Liquidaciones (Admin)</Text>

      {/* KPIs */}
      <View style={s.kpisRow}>
        <View style={s.kpiBox}>
          <Text style={s.kpiTitle}>Total período</Text>
          <Text style={s.kpiValue}>{currency(kpis.totalPeriodo)}</Text>
        </View>
        <View style={s.kpiBox}>
          <Text style={s.kpiTitle}>Pagos (últ. 14 días)</Text>
          <Text style={s.kpiValue}>{kpis.pagosUlt14}</Text>
        </View>
      </View>

      <Text style={s.sectionTitle}>Ingresos diarios (acreditado)</Text>

      {/* Gráfico con scroll horizontal para no amontonar labels */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ width: chartWidth }}>
          {loading ? (
            <View style={s.center}>
              <ActivityIndicator color="#2aa26d" />
              <Text style={s.muted}>Cargando…</Text>
            </View>
          ) : chartData.length === 0 ? (
            <View style={s.emptyChart}>
              <Text style={s.muted}>Sin datos aún.</Text>
            </View>
          ) : (
            <VictoryChart
              padding={{ top: 16, bottom: 48, left: 48, right: 16 }}
              domainPadding={{ x: 18, y: 12 }}
              width={chartWidth}
            >
              <VictoryAxis
                tickValues={chartData.map((d) => d.x)}
                tickFormat={(t) => String(t).slice(5)} // MM-DD
                style={{
                  tickLabels: { fontSize: 10, padding: 10, angle: 0 },
                  axis: { stroke: '#cbd5e1' },
                  grid: { stroke: '#f1f5f9' },
                }}
              />
              <VictoryAxis
                dependentAxis
                tickFormat={(v) => `$${Number(v).toLocaleString('es-AR')}`}
                style={{
                  tickLabels: { fontSize: 10, padding: 6 },
                  axis: { stroke: '#cbd5e1' },
                  grid: { stroke: '#f1f5f9' },
                }}
              />
              <VictoryGroup data={chartData}>
                <VictoryLine
                  interpolation="monotoneX"
                  style={{ data: { stroke: '#22c55e', strokeWidth: 2 } }}
                  y="y"
                  x="x"
                />
                <VictoryScatter
                  size={3.5}
                  style={{ data: { fill: '#16a34a' } }}
                  y="y"
                  x="x"
                />
              </VictoryGroup>
            </VictoryChart>
          )}
        </View>
      </ScrollView>

      <Text style={[s.sectionTitle, { marginTop: 16 }]}>Días</Text>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator color="#2aa26d" />
          <Text style={s.muted}>Cargando…</Text>
        </View>
      ) : rows.length === 0 ? (
        <View style={s.center}>
          <Text style={s.muted}>No hay liquidaciones registradas.</Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {rows.map((r) => (
            <TouchableOpacity
              key={r.day}
              style={s.dayCard}
              onPress={() => goDetail(r.day)}
              activeOpacity={0.85}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.dayTitle}>{r.day}</Text>
                <Text style={s.daySub}>
                  Pagos: {r.countFull + r.countDeposit} — Totales: {r.countFull} — Señas: {r.countDeposit}
                </Text>
              </View>
              <Text style={s.dayAmount}>{currency(r.total)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  h1: { fontSize: 26, fontWeight: '900', color: '#111', marginBottom: 12 },

  kpisRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  kpiTitle: { color: '#6b7280', fontWeight: '700', marginBottom: 6 },
  kpiValue: { color: '#111', fontSize: 22, fontWeight: '900' },

  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#059669', marginVertical: 10 },

  emptyChart: {
    height: 220,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dayCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dayTitle: { fontWeight: '900', fontSize: 16, color: '#111' },
  daySub: { color: '#6b7280', marginTop: 2, fontSize: 12, fontWeight: '700' },
  dayAmount: { fontWeight: '900', fontSize: 18, color: '#111' },

  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  muted: { color: '#6b7280' },
});
