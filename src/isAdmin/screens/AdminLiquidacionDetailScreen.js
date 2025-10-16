// src/isAdmin/screens/AdminLiquidacionDetailScreen.js
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { db } from '../../services/firebase';

const toARS = (n) => `$${Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;

export default function AdminLiquidacionDetailScreen({ route }) {
  const { complexId, date } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const col = collection(db, 'complejos', complexId, 'reservas');
        const qy = query(
          col,
          where('fecha', '==', date),
          where('estado', '==', 'confirmada'),
          orderBy('hora', 'asc')
        );
        const snap = await getDocs(qy);
        const out = [];
        snap.forEach((d) => {
          const r = { id: d.id, ...d.data() };
          const p = r.pago || {};
          if (String(p.status || '').toLowerCase() !== 'approved') return;

          const baseFrac = Number(p.amount_base_fraction ?? 0) || 0;
          const commission = Number(p.commission ?? 1000) || 1000;
          const acreditado = Math.max(0, baseFrac - commission); // 👈 lo que ve el admin (sin revelar comisión)

          out.push({
            id: r.id,
            hora: r.hora,
            tipo: r.tipo,
            nombre: r.fullName || r.nombre || r.displayName || '—',
            modalidad: p.payFull === true ? 'TOTAL' : 'SEÑA',
            importeAcreditado: acreditado,
          });
        });

        if (!alive) return;
        setRows(out);
      } catch (e) {
        console.log(e);
        setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [complexId, date]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#0a7" />
        <Text style={s.muted}>Cargando detalle…</Text>
      </View>
    );
  }

  const total = rows.reduce((acc, r) => acc + (r.importeAcreditado || 0), 0);
  const cFull = rows.filter(r => r.modalidad === 'TOTAL').length;
  const cDep = rows.filter(r => r.modalidad === 'SEÑA').length;

  return (
    <View style={s.container}>
      <Text style={s.h1}>Detalle — {date}</Text>

      <View style={s.rowCards}>
        <View style={s.card}>
          <Text style={s.label}>Total del día</Text>
          <Text style={s.value}>{toARS(total)}</Text>
        </View>
        <View style={s.card}>
          <Text style={s.label}>Pagos</Text>
          <Text style={s.value}>{rows.length}</Text>
          <Text style={s.sub}>{cFull} totales · {cDep} señas</Text>
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(it) => it.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <View style={s.item}>
            <View style={{ flex: 1 }}>
              <Text style={s.itemTitle}>{item.hora} — F{item.tipo} — {item.nombre}</Text>
              <Text style={[s.badge, item.modalidad === 'TOTAL' ? s.badgeOk : s.badgeInfo]}>
                {item.modalidad}
              </Text>
            </View>
            <Text style={s.itemAmount}>{toARS(item.importeAcreditado)}</Text>
          </View>
        )}
        contentContainerStyle={{ paddingVertical: 8 }}
        ListEmptyComponent={<Text style={s.muted}>Sin pagos para este día.</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f9f9f9' },
  h1: { fontSize: 18, fontWeight: '900', color: '#111', marginBottom: 10 },
  rowCards: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#eee', alignItems: 'center' },
  label: { color: '#666', fontSize: 12 },
  value: { color: '#111', fontSize: 18, fontWeight: 'bold' },
  sub: { color: '#666', fontSize: 12, marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee' },
  itemTitle: { fontWeight: '800', color: '#111' },
  itemAmount: { fontWeight: '900', color: '#111' },
  badge: { marginTop: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', color: '#0a7', fontWeight: '900' },
  badgeOk: { backgroundColor: '#e7f8ef', color: '#15803d' },
  badgeInfo: { backgroundColor: '#e6f0ff', color: '#1d4ed8' },
});
