// src/isUser/screens/DisponibilidadScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { fetchComplejosActivos } from '../../services/complejos';
import { contarReservas } from '../../services/reservas';

const TIPO_OPCIONES = [5, 6, 7, 11];
const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

// YYYY-MM-DD de hoy
const todayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

// 👇 Parseo **local** para evitar corrimiento por zona horaria
const parseYmd = (ymd) => {
  const [y, m, d] = (ymd || todayStr()).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

function getNextDays(n = 14) {
  const arr = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    arr.push({
      key: d.toISOString().split('T')[0], // YYYY-MM-DD
      date: d,
      dayName: DAYS_ES[d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS_ES[d.getMonth()],
      isToday: i === 0,
    });
  }
  return arr;
}

const uniqSorted = (arr) =>
  Array.from(new Set(arr)).sort((a, b) => {
    const [ha, ma = 0] = a.split(':').map(Number);
    const [hb, mb = 0] = b.split(':').map(Number);
    return ha === hb ? ma - mb : ha - hb;
  });

function DayItem({ item, selected, onPress }) {
  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      style={[styles.dayCard, selected && styles.dayCardActive]}
      activeOpacity={0.9}
    >
      <Text style={[styles.dayMonth, selected && styles.dayMonthActive]}>{item.dayName}</Text>
      <Text style={[styles.dayNumber, selected && styles.dayNumberActive]}>
        {String(item.dayNum).padStart(2, '0')}
      </Text>
      {item.isToday && !selected && <Text style={styles.hoyPill}>Hoy</Text>}
    </TouchableOpacity>
  );
}

/* -------------------- helpers de precio por tipo -------------------- */
function parseNumberLoose(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    // quita símbolos y miles, conserva decimales
    const cleaned = v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
    const num = Number(cleaned);
    if (Number.isFinite(num)) return num;
  }
  return null;
}

function pickPriceForTipo(complejo, tipo) {
  // intenta priceByType (keys "5", "6", "7", "11")
  const map = complejo?.priceByType || null;
  if (map && (String(tipo) in map || tipo in map)) {
    const val = map[String(tipo)] ?? map[tipo];
    const n = parseNumberLoose(val);
    if (n !== null) return n;
  }
  // fallback a price general del complejo
  const n2 = parseNumberLoose(complejo?.price);
  if (n2 !== null) return n2;

  return null; // sin precio
}

function formatArs(n) {
  try { return '$' + Number(n).toLocaleString('es-AR'); } catch { return `$${n}`; }
}
/* ------------------------------------------------------------------- */

export default function DisponibilidadScreen() {
  const navigation = useNavigation();

  const [tipo, setTipo]   = useState(null);
  const [fecha, setFecha] = useState(todayStr());
  const [hora, setHora]   = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const [complejos, setComplejos] = useState([]);
  const [horasOpciones, setHorasOpciones] = useState([]);
  const [resultados, setResultados] = useState([]);

  // controla colapso del carrusel
  const [daysCollapsed, setDaysCollapsed] = useState(false);

  const diasMemo = useMemo(() => getNextDays(14), []);
  const daysRef = useRef(null);

  useEffect(() => {
    (async () => {
      const rows = await fetchComplejosActivos();
      setComplejos(rows);
    })();
  }, []);

  useEffect(() => {
    if (!tipo) { setHorasOpciones([]); setHora(''); return; }
    const all = [];
    for (const c of complejos) {
      const hb = c?.horariosBase?.[String(tipo)];
      if (Array.isArray(hb)) all.push(...hb);
    }
    const fallback = all.length === 0
      ? ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00']
      : all;
    const ordered = uniqSorted(fallback);
    setHorasOpciones(ordered);
    if (hora && !ordered.includes(hora)) setHora('');
  }, [tipo, complejos]);

  const puedeBuscar = useMemo(() => !!tipo && !!fecha && !!hora, [tipo, fecha, hora]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!puedeBuscar) { setResultados([]); setErr(null); setLoading(false); return; }
      try {
        setErr(null); setLoading(true);
        const candidatos = complejos.filter((c) => Array.isArray(c.tipos) && c.tipos.includes(tipo));
        const checks = await Promise.all(
          candidatos.map(async (c) => {
            const totalTipo = (c.canchas && typeof c.canchas[tipo] === 'number')
              ? c.canchas[tipo]
              : (c.tipos.includes(tipo) ? 1 : 0);
            const count = await contarReservas({ complejoId: c.id, fecha, tipo, hora });
            const disponibles = Math.max(totalTipo - count, 0);

            // 👇 precio por tipo desde la BDD (priceByType) con fallback a price general
            const priceNum = pickPriceForTipo(c, tipo);
            const priceLabel = priceNum != null ? formatArs(priceNum) : '';

            return {
              id: c.id,
              name: c.name || 'Sin nombre',
              address: c.address || '—',
              phone: c.phone || '',
              photoUrl: c.photoUrl || '',
              priceNum,           // numérico (para usos futuros)
              priceLabel,         // string formateado para UI
              disponibles,
              totalTipo,
            };
          })
        );
        if (!cancelled) setResultados(checks.sort((a, b) => b.disponibles - a.disponibles));
      } catch (e) {
        if (!cancelled) setErr(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [puedeBuscar, tipo, fecha, hora, complejos]);

  // Mes siempre desde la fecha **parseada local**
  const monthLabel = MONTHS_ES[parseYmd(fecha).getMonth()];

  const onSelectDay = (day) => {
    if (day.key === fecha) {
      setDaysCollapsed((p) => !p); // toggle si toco el mismo
    } else {
      setFecha(day.key);
      setDaysCollapsed(true);      // colapsa siempre al elegir
    }
  };

  const Header = () => (
    <View>
      <Text style={styles.title}>Buscar disponibilidad</Text>

      <Text style={styles.label}>Tipo de cancha</Text>
      <View style={styles.row}>
        {TIPO_OPCIONES.map((t) => {
          const active = tipo === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setTipo((prev) => (prev === t ? null : t))}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.label, { marginTop: 6 }]}>{`Fecha — ${monthLabel}`}</Text>

      {/* Slot de altura fija: evita “salto” visual */}
      <View style={styles.dayStripSlot}>
        {daysCollapsed ? (
          <TouchableOpacity
            onPress={() => setDaysCollapsed(false)}
            activeOpacity={0.9}
            style={[styles.dayCard, styles.dayCardActive]}
          >
            <Text style={[styles.dayMonth, styles.dayMonthActive]}>
              {DAYS_ES[parseYmd(fecha).getDay()]}
            </Text>
            <Text style={[styles.dayNumber, styles.dayNumberActive]}>
              {String(parseYmd(fecha).getDate()).padStart(2, '0')}
            </Text>
          </TouchableOpacity>
        ) : (
          <FlatList
            ref={daysRef}
            horizontal
            data={diasMemo}
            keyExtractor={(it) => it.key}
            renderItem={({ item }) => (
              <DayItem item={item} selected={fecha === item.key} onPress={onSelectDay} />
            )}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          />
        )}
      </View>

      <Text style={[styles.label, { marginTop: 12 }]}>Hora</Text>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {horasOpciones.map((h) => {
          const active = hora === h;
          return (
            <TouchableOpacity
              key={h}
              onPress={() => setHora((prev) => (prev === h ? '' : h))}
              style={[styles.chip, active && styles.chipActive, { marginBottom: 8 }]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{h}</Text>
            </TouchableOpacity>
          );
        })}
        {horasOpciones.length === 0 && (
          <Text style={{ color: '#666' }}>Elegí un tipo para ver los horarios.</Text>
        )}
      </View>

      {loading && (
        <View style={styles.centerMsg}>
          <ActivityIndicator />
          <Text style={{ marginTop: 6, color: '#666' }}>Buscando…</Text>
        </View>
      )}
      {!!err && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#B00020', textAlign: 'center' }}>
            {String(err?.message || err)}
          </Text>
        </View>
      )}
      {!loading && resultados.length === 0 && !!tipo && !!fecha && !!hora && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>Sin resultados para tu búsqueda.</Text>
        </View>
      )}
      {!(!!tipo && !!fecha && !!hora) && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>
            Completá tipo, fecha y hora para ver disponibilidad.
          </Text>
        </View>
      )}
    </View>
  );

  const renderItem = ({ item }) => {
    const disponible = item.disponibles > 0;
    const priceLabel = item.priceLabel || '';
    return (
      <View style={styles.card}>
        {/* fila nombre + precio */}
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
        </View>

        <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
        <View style={{ height: 8 }} />

        <Text style={[styles.badge, disponible ? styles.badgeOk : styles.badgeNo]}>
          {disponible
            ? `Cancha de ${tipo} disponible a las ${hora} hs`
            : `Sin disponibilidad de ${tipo} a las ${hora} hs`}
        </Text>

        {disponible && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Checkout', {
              complejoId: item.id,
              name: item.name,
              address: item.address,
              fecha,
              hora,
              tipo,
              // 👇 mandamos el mismo label (UI) y, por si lo necesitás luego, el numérico
              price: priceLabel,
              priceNum: item.priceNum ?? null,
            })}
            style={styles.reserveBtn}
            activeOpacity={0.9}
          >
            <Text style={styles.reserveBtnText}>Reservar</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <FlatList
      data={resultados}
      keyExtractor={(it) => it.id}
      renderItem={renderItem}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={<Header />}
      contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  label: { fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },

  chip: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 14, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '700', color: '#333' },
  chipTextActive: { color: '#fff' },

  dayCard: {
    width: 70, height: 80, borderRadius: 12, borderWidth: 1, borderColor: '#ddd',
    backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
  },
  dayCardActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  dayMonth: { fontSize: 13, color: '#333', marginBottom: 4 },
  dayMonthActive: { color: '#fff' },
  dayNumber: { fontSize: 20, fontWeight: '800', color: '#333' },
  dayNumberActive: { color: '#fff' },
  hoyPill: { position: 'absolute', bottom: 4, fontSize: 10, color: '#0a7', fontWeight: '700' },

  // altura fija para que no “salte”
  dayStripSlot: { minHeight: 96, justifyContent: 'center' },

  centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 10 },

  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#eee',
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontWeight: '800', marginBottom: 4 },
  price: { fontWeight: '800', color: '#0a7' },
  addr: { color: '#555' },

  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontWeight: '700' },
  badgeOk: { backgroundColor: '#eefaf5', color: '#0a7' },
  badgeNo: { backgroundColor: '#fde7e7', color: '#b00020' },

  reserveBtn: {
    marginTop: 10, backgroundColor: '#0a7', paddingVertical: 10, borderRadius: 10, alignItems: 'center',
  },
  reserveBtnText: { color: '#fff', fontWeight: '800' },
});
