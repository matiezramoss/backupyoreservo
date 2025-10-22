// src/isCheck/screens/DisponibilidadScreen.js
import {
    collection,
    onSnapshot,
    query,
    where
} from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../services/firebase';

// Utils
const todayStr = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};
const addDaysStr = (yyyy_mm_dd, delta) => {
  if (!yyyy_mm_dd) return yyyy_mm_dd;
  const [y, m, d] = yyyy_mm_dd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
};

// Normaliza el "tipo" para agrupar (si viene "7" string lo tratamos como "7")
const normTipoKey = (t) => {
  if (t == null) return null;
  const n = Number(t);
  if (!Number.isNaN(n)) return String(n);
  return String(t);
};

export default function DisponibilidadScreen() {
  const [loading, setLoading] = useState(true);

  // Filtros
  const [fecha, setFecha] = useState(todayStr());
  const [tipoFilter, setTipoFilter] = useState('all'); // 'all' | '5' | '6' | ...
  const [horaFilter, setHoraFilter] = useState('all'); // 'all' o "HH:mm"

  // Complejos (isActive)
  const [complejos, setComplejos] = useState([]); // [{id, name, canchas:{}, horariosBase:{}, ...}]

  // Conteos por complejo → tipo → hora => cantidad confirmadas
  const reservasRefMap = useRef({});
  const [countsByComplex, setCountsByComplex] = useState({}); // { [complexId]: { [tipoKey]: { [hora]: number } } }

  // ---- Suscripción a complejos activos
  useEffect(() => {
    const qref = query(collection(db, 'complejos'), where('isActive', '==', true));
    const unsub = onSnapshot(qref, (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setComplejos(arr);
      setLoading(false);
    }, (err) => {
      console.error('[Disponibilidad] complejos error:', err);
      Alert.alert('Error', 'No pudimos cargar la lista de complejos.');
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // ---- Suscripciones a reservas confirmadas por complejo para la fecha
  useEffect(() => {
    // Limpio suscripciones anteriores
    for (const id in reservasRefMap.current) {
      try { reservasRefMap.current[id]?.(); } catch {}
    }
    reservasRefMap.current = {};

    // Reinicio estructura de conteos
    setCountsByComplex({});

    // Por cada complejo, escucho todas las reservas confirmadas de esa FECHA.
    complejos.forEach((cx) => {
      const reservasCol = collection(db, 'complejos', cx.id, 'reservas');
      const qref = query(
        reservasCol,
        where('fecha', '==', String(fecha)),
        where('estado', '==', 'confirmada') // solo confirmadas ocupan cupo
      );

      const unsub = onSnapshot(qref, (snap) => {
        const next = {};
        snap.forEach((d) => {
          const r = d.data() || {};
          const tipoKey = normTipoKey(r.tipo);
          const hora = String(r.hora || '');
          if (!tipoKey || !hora) return;
          if (!next[tipoKey]) next[tipoKey] = {};
          next[tipoKey][hora] = (next[tipoKey][hora] || 0) + 1;
        });

        setCountsByComplex((prev) => ({
          ...prev,
          [cx.id]: next,
        }));
      }, (err) => {
        console.error('[Disponibilidad] reservas error:', cx.id, err?.message || err);
      });

      reservasRefMap.current[cx.id] = unsub;
    });

    return () => {
      // limpiar al cambiar filtros
      for (const id in reservasRefMap.current) {
        try { reservasRefMap.current[id]?.(); } catch {}
      }
      reservasRefMap.current = {};
    };
  }, [complejos, fecha]);

  // ---- Tipos posibles globales (para el selector)
  const tiposGlobales = useMemo(() => {
    const s = new Set();
    complejos.forEach((cx) => {
      const canchas = cx?.canchas || {};
      Object.keys(canchas).forEach((k) => {
        if (Number(canchas[k]) > 0) s.add(String(k));
      });
    });
    // fallback si quedara vacío
    const arr = Array.from(s);
    if (!arr.length) return ['5', '6', '7', '8', '10', '11'];
    return arr.sort((a, b) => Number(a) - Number(b));
  }, [complejos]);

  // ---- Funcion para calcular horas a mostrar por complejo y tipo
  const getHorasFor = (cx, tipoKey) => {
    const hb = cx?.horariosBase || {};
    const arr = hb?.[tipoKey] || hb?.[Number(tipoKey)] || [];
    // si en bdd vino string coma-separada (ej: "07:00,12:00"), normalizo
    if (typeof arr === 'string') {
      return arr.split(',').map((x) => String(x).trim()).filter(Boolean);
    }
    // si es array, normalizo 0-pad HH:mm
    return (Array.isArray(arr) ? arr : []).map((h) => {
      const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return String(h);
      const HH = String(m[1]).padStart(2, '0');
      const MM = String(m[2]).padStart(2, '0');
      return `${HH}:${MM}`;
    });
  };

  // ---- Render de una fila "tipo"
  const renderTipoBlock = (cx, tipoKey) => {
    const canchasObj = cx?.canchas || {};
    const totalCanchas = Number(canchasObj?.[tipoKey] ?? canchasObj?.[Number(tipoKey)] ?? 0);
    if (totalCanchas <= 0) return null; // este complejo no tiene canchas de este tipo

    const horasBase = getHorasFor(cx, tipoKey);
    if (!horasBase.length) return null;

    const counts = countsByComplex?.[cx.id]?.[tipoKey] || {};
    const horas = horasBase
      .filter((h) => horaFilter === 'all' ? true : h === horaFilter);

    return (
      <View key={`${cx.id}-${tipoKey}`} style={styles.tipoBlock}>
        <Text style={styles.tipoTitle}>F{tipoKey} · {totalCanchas} canchas</Text>

        {horas.map((h) => {
          const ocupadas = Number(counts?.[h] || 0);
          const libres = Math.max(totalCanchas - ocupadas, 0);
          const color = libres > 0 ? '#0a7' : '#b00020';
          return (
            <View key={`${cx.id}-${tipoKey}-${h}`} style={styles.row}>
              <Text style={styles.hora}>{h}</Text>
              <Text style={[styles.badge, { backgroundColor: libres > 0 ? '#E7FAF1' : '#FDECEC', borderColor: libres > 0 ? '#BDF0DA' : '#F5C2C7' }]}>
                <Text style={[styles.badgeTxt, { color }]}>{libres} libres</Text>
              </Text>
              <Text style={styles.smallMuted}>
                ({ocupadas} ocupadas de {totalCanchas})
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderComplejo = ({ item: cx }) => {
    const tiposCanchas = Object.keys(cx?.canchas || {}).filter((k) => Number(cx.canchas[k]) > 0);
    if (!tiposCanchas.length) return null;

    const tiposToShow = tipoFilter === 'all'
      ? tiposCanchas.sort((a, b) => Number(a) - Number(b))
      : (tiposCanchas.includes(tipoFilter) ? [tipoFilter] : []);

    if (!tiposToShow.length) return null;

    return (
      <View style={styles.card}>
        <Text style={styles.cpxTitle}>{cx?.name || cx?.id || 'Complejo'}</Text>
        <Text style={styles.cpxAddr}>{cx?.address || ''}</Text>

        {tiposToShow.map((tk) => renderTipoBlock(cx, String(tk)))}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Filtros */}
      <View style={styles.filters}>
        <View style={styles.dateRow}>
          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => setFecha(addDaysStr(fecha, -1))}
          >
            <Text style={styles.navBtnTxt}>‹</Text>
          </TouchableOpacity>

          <View style={styles.dateBox}>
            <Text style={styles.dateTxt}>{fecha}</Text>
          </View>

          <TouchableOpacity
            style={styles.navBtn}
            onPress={() => setFecha(addDaysStr(fecha, +1))}
          >
            <Text style={styles.navBtnTxt}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.chip, { marginLeft: 8 }]}
            onPress={() => setFecha(todayStr())}
          >
            <Text style={styles.chipTxt}>Hoy</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.selectorRow}>
          {/* Tipo */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              onPress={() => setTipoFilter('all')}
              style={[styles.chip, tipoFilter === 'all' && styles.chipActive]}
            >
              <Text style={[styles.chipTxt, tipoFilter === 'all' && styles.chipTxtActive]}>Todos</Text>
            </TouchableOpacity>
            {tiposGlobales.map((tk) => (
              <TouchableOpacity
                key={tk}
                onPress={() => setTipoFilter(String(tk))}
                style={[styles.chip, tipoFilter === String(tk) && styles.chipActive]}
              >
                <Text style={[styles.chipTxt, tipoFilter === String(tk) && styles.chipTxtActive]}>F{tk}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Horario (texto simple — exact match HH:mm) */}
        <View style={styles.selectorRow}>
          <TouchableOpacity
            onPress={() => setHoraFilter('all')}
            style={[styles.chip, horaFilter === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, horaFilter === 'all' && styles.chipTxtActive]}>Todos los horarios</Text>
          </TouchableOpacity>
          <View style={[styles.inputBox]}>
            <TextInput
              placeholder="Filtrar HH:mm (ej: 22:00)"
              value={horaFilter === 'all' ? '' : horaFilter}
              onChangeText={(v) => setHoraFilter(v?.trim() ? v.trim() : 'all')}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              inputMode="numeric"
            />
          </View>
        </View>
      </View>

      {/* Lista por Complejo */}
      <FlatList
        data={complejos}
        keyExtractor={(cx) => cx.id}
        renderItem={renderComplejo}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        ListEmptyComponent={<Text style={{ paddingHorizontal: 12 }}>No hay complejos activos.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },

  filters: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 2, backgroundColor: '#fff' },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  navBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#183556', borderRadius: 10 },
  navBtnTxt: { color: '#fff', fontWeight: '900' },
  dateBox: { marginHorizontal: 8, backgroundColor: '#f2f2f2', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  dateTxt: { color: '#183556', fontWeight: '800' },

  selectorRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  chip: { backgroundColor: '#183556', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, marginRight: 6 },
  chipActive: { backgroundColor: '#0a7' },
  chipTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  chipTxtActive: { color: '#fff' },

  inputBox: { flex: 1, backgroundColor: '#fff' },
  input: {
    borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 8, color: '#183556',
  },

  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 12 },
  cpxTitle: { fontWeight: '900', color: '#183556', fontSize: 16 },
  cpxAddr: { color: '#183556', marginTop: 2, marginBottom: 8 },

  tipoBlock: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#f2f2f2', paddingTop: 8 },
  tipoTitle: { fontWeight: '900', color: '#183556', marginBottom: 6 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  hora: { width: 64, fontWeight: '800', color: '#183556' },
  badge: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14 },
  badgeTxt: { fontWeight: '800' },
  smallMuted: { color: '#6b7280' },
});
