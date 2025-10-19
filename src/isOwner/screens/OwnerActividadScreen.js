// src/isOwner/screens/OwnerActividadScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { subscribeOwnerActividad } from '../../services/ownerActividad';

function normalize(s) {
  if (typeof s !== 'string') return '';
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

function groupByFecha(rows) {
  const map = new Map(); // fecha -> []
  for (const r of rows) {
    const f = r?.fecha || '—';
    if (!map.has(f)) map.set(f, []);
    map.get(f).push(r);
  }
  // ordenar fechas desc (YYYY-MM-DD string ordena bien)
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
    .map(([fecha, items]) => ({ fecha, items }));
}

export default function OwnerActividadScreen() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const unsub = subscribeOwnerActividad(
      (data) => {
        setRows(data);
        setLoading(false);
      },
      (e) => {
        setErr(e);
        setLoading(false);
      },
      { max: 800 }
    );
    return unsub;
  }, []);

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return rows;
    return rows.filter((r) => {
      const nombre = normalize(r?.fullName || r?.nombre || r?.displayName || '');
      const email  = normalize(r?.email || '');
      const tel    = normalize(r?.telefono || r?.phone || '');
      const comple = normalize(r?.complejoNombre || r?.complejoName || r?.complejoId || '');
      const tipo   = String(r?.tipo ?? '').toLowerCase();
      const fecha  = normalize(r?.fecha || '');
      const hora   = normalize(r?.hora || '');
      return (
        nombre.includes(q) ||
        email.includes(q) ||
        tel.includes(q) ||
        comple.includes(q) ||
        tipo.includes(q) ||
        fecha.includes(q) ||
        hora.includes(q)
      );
    });
  }, [rows, query]);

  const grouped = useMemo(() => groupByFecha(filtered), [filtered]);

  const Header = () => (
    <View style={s.header}>
      <Ionicons name="flash-outline" size={18} color="#0a7" />
      <Text style={s.headerTitle}>Actividad (pagos confirmados)</Text>
    </View>
  );

  const SearchBar = () => (
    <View style={s.searchRow}>
      <Ionicons name="search" size={18} color="#666" />
      <TextInput
        style={s.searchInput}
        placeholder="Buscar por nombre, email, complejo, fecha, hora…"
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />
      {!!query && (
        <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close-circle" size={18} color="#999" />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderRow = ({ item }) => {
    const nombre = item?.fullName || item?.nombre || item?.displayName || '—';
    const email  = item?.email || '—';
    const tel    = item?.telefono || item?.phone || '—';
    const comple = item?.complejoNombre || item?.complejoName || item?.complejoId || '—';
    const tipo   = item?.tipo != null ? `F${item.tipo}` : '—';
    const hora   = item?.hora || '—';

    // Pago (si existe)
    const pay = item?.pago || {};
    const total = pay?.amount_total ?? pay?.amount;
    const totalLabel = total != null ? `$${Number(total).toLocaleString('es-AR')}` : '';

    const modalidad = pay?.payFull ? 'Pago total' : (pay?.deposit_pct != null ? `Seña ${pay.deposit_pct}%` : '');

    return (
      <View style={s.card}>
        <View style={s.rowTop}>
          <Text style={s.title} numberOfLines={1}>{nombre}</Text>
          {!!totalLabel && <Text style={s.badgeAmount}>{totalLabel}</Text>}
        </View>
        <Text style={s.line}><Text style={s.k}>Complejo:</Text> {comple}</Text>
        <Text style={s.line}><Text style={s.k}>Fecha:</Text> {item?.fecha || '—'}  <Text style={s.k}>Hora:</Text> {hora}  <Text style={s.k}>Tipo:</Text> {tipo}</Text>
        <Text style={s.line}><Text style={s.k}>Email:</Text> {email}  <Text style={s.k}>Tel:</Text> {tel}</Text>
        {!!modalidad && <Text style={[s.line, { color: '#0a7', fontWeight: '800' }]}>{modalidad}</Text>}
      </View>
    );
  };

  const renderSection = ({ item }) => {
    return (
      <View style={{ marginBottom: 14 }}>
        <Text style={s.sectionTitle}>{item.fecha}</Text>
        <FlatList
          data={item.items}
          keyExtractor={(r) => r._path || r.id}
          renderItem={renderRow}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          scrollEnabled={false}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <Header />
      <SearchBar />

      {loading && (
        <View style={s.center}>
          <ActivityIndicator />
          <Text style={{ marginTop: 8, color: '#666' }}>Cargando actividad…</Text>
        </View>
      )}

      {!!err && !loading && (
        <View style={s.center}>
          <Text style={{ fontWeight: '800' }}>Ups, algo falló</Text>
          <Text style={{ marginTop: 6, color: '#666' }}>{String(err?.message || err)}</Text>
        </View>
      )}

      {!loading && !err && grouped.length === 0 && (
        <View style={s.center}>
          <Text style={{ fontWeight: '800' }}>Sin actividad</Text>
          <Text style={{ marginTop: 6, color: '#666' }}>No hay pagos confirmados para mostrar.</Text>
        </View>
      )}

      {!loading && !err && grouped.length > 0 && (
        <FlatList
          data={grouped}
          keyExtractor={(g) => g.fecha}
          renderItem={renderSection}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: Platform.OS === 'android' ? 10 : 6, paddingBottom: 6,
  },
  headerTitle: { fontWeight: '900', fontSize: 18, color: '#111' },

  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginBottom: 10,
    borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10,
    paddingHorizontal: 12, height: 40, backgroundColor: '#fff',
  },
  searchInput: { flex: 1 },

  sectionTitle: {
    fontWeight: '900', fontSize: 14, color: '#0a7',
    marginHorizontal: 16, marginBottom: 6, marginTop: 8,
  },

  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: '#eee',
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { flex: 1, fontWeight: '900', color: '#111' },
  k: { fontWeight: '800', color: '#333' },
  line: { color: '#444', marginTop: 2 },
  badgeAmount: { fontWeight: '900', color: '#0a7' },
});
