// src/isUser/screens/DisponibilidadComplejoScreen.js
import { useNavigation, useRoute } from '@react-navigation/native';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../../services/firebase';
import { contarReservas } from '../../services/reservas';

// 🔹 Fallback global por TIPO (si el complejo NO tiene horarios para ese tipo)
const DEFAULT_GLOBAL_HOURS_BY_TIPO = {
  5: ['17:00','18:00','19:00','20:00','21:00','22:00','23:00'],
  6: ['17:00','18:00','19:00','20:00','21:00','22:00','23:00'],
  7: ['17:00','18:00','19:00','20:00','21:00','22:00','23:00'],
  8: ['18:00','19:00','20:00','21:00','22:00','23:00'],
  9: ['18:00','19:00','20:00','21:00','22:00','23:00'],
  10:['18:00','19:00','20:00','21:00','22:00','23:00'],
  11:['18:00','19:00','20:00','21:00','22:00','23:00'],
};

const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

const pad2 = (n) => String(n).padStart(2, '0');

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
};

const parseYmd = (ymd) => {
  const [y, m, d] = (ymd || todayStr()).split('-').map(Number);
  return new Date(y, (m||1)-1, d||1);
};

const ymdLocal = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth()+1)}-${pad2(date.getDate())}`;

function getNextDays(n = 14) {
  const arr = [];
  const base = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    arr.push({
      key: ymdLocal(d),
      date: d,
      dayName: DAYS_ES[d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS_ES[d.getMonth()],
      isToday: i === 0,
    });
  }
  return arr;
}

const normHHMM = (v) => {
  if (typeof v !== 'string') return v;
  const m = v.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return v.trim();
  const hh = pad2(Number(m[1]));
  const mm = m[2];
  return `${hh}:${mm}`;
};

const uniqSortedHHMM = (arr) =>
  Array.from(new Set((arr || []).map(normHHMM))).sort((a, b) => {
    const [ha, ma = 0] = String(a).split(':').map(Number);
    const [hb, mb = 0] = String(b).split(':').map(Number);
    return ha === hb ? ma - mb : ha - hb;
  });

/* -------------------- precio -------------------- */
function parseNumberLoose(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
    const num = Number(cleaned);
    if (Number.isFinite(num)) return num;
  }
  return null;
}
function pickPriceForTipo(complejo, tipo) {
  const map = complejo?.priceByType || null;
  if (map && (String(tipo) in map || tipo in map)) {
    const val = map[String(tipo)] ?? map[tipo];
    const n = parseNumberLoose(val);
    if (n !== null) return n;
  }
  const n2 = parseNumberLoose(complejo?.price);
  if (n2 !== null) return n2;
  return null;
}
function formatArs(n) {
  try { return '$' + Number(n).toLocaleString('es-AR'); } catch { return `$${n}`; }
}
/* ------------------------------------------------ */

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

/* ---------- Helpers solo-del-complejo ---------- */
// Tipos declarados por el complejo (canchas>0, horariosBase[key], o tipos[])
const extractTiposFromComplejo = (c) => {
  const s = new Set();

  if (c?.canchas && typeof c.canchas === 'object') {
    Object.entries(c.canchas).forEach(([k, v]) => {
      const t = Number(k);
      if (Number.isFinite(t) && Number(v) > 0) s.add(t);
    });
  }

  if (c?.horariosBase && typeof c.horariosBase === 'object') {
    Object.entries(c.horariosBase).forEach(([k, arr]) => {
      const t = Number(k);
      if (Number.isFinite(t) && Array.isArray(arr) && arr.length > 0) s.add(t);
    });
  }

  if (Array.isArray(c?.tipos)) {
    c.tipos.forEach((t0) => {
      const t = Number(t0);
      if (Number.isFinite(t)) s.add(t);
    });
  }

  return Array.from(s).sort((a, b) => a - b);
};

// Horarios para un tipo: SOLO del complejo (o fallback por tipo; o genérico)
function horasParaTipo({ complejo, tipo }) {
  const tKey = String(tipo);

  // 1) propios del complejo
  const delComplejo = Array.isArray(complejo?.horariosBase?.[tKey])
    ? complejo.horariosBase[tKey]
    : null;
  if (delComplejo && delComplejo.length) return delComplejo;

  // 2) fallback por tipo
  const defTipo = DEFAULT_GLOBAL_HOURS_BY_TIPO?.[tipo];
  if (Array.isArray(defTipo) && defTipo.length) return defTipo;

  // 3) fallback genérico
  return ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];
}
/* ----------------------------------------------- */

export default function DisponibilidadComplejoScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { complejoId } = route.params || {};

  const [complejo, setComplejo] = useState(null);
  const [loadingComplejo, setLoadingComplejo] = useState(true);
  const [err, setErr] = useState(null);

  // 🔹 TIPOS dinámicos SOLO del complejo
  const [tiposOpciones, setTiposOpciones] = useState([]);

  const [tipo, setTipo]   = useState(null);
  const [fecha, setFecha] = useState(todayStr());
  const [hora, setHora]   = useState('');
  const [loading, setLoading] = useState(false);

  const [horasOpciones, setHorasOpciones] = useState([]);
  const [result, setResult] = useState(null);

  const [daysCollapsed, setDaysCollapsed] = useState(false);
  const diasMemo = useMemo(() => getNextDays(14), []);
  const daysRef = useRef(null);

  useEffect(() => {
    navigation.setOptions({ title: 'Disponibilidad' });
  }, [navigation]);

  // 🔹 Cargar el complejo actual
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoadingComplejo(true);
        const ref = doc(db, 'complejos', String(complejoId));
        const snap = await getDoc(ref);
        if (!alive) return;
        const c = snap.exists() ? { id: snap.id, ...snap.data() } : null;
        setComplejo(c);
        // tipos del propio complejo
        const tipos = c ? extractTiposFromComplejo(c) : [];
        setTiposOpciones(tipos);
        // si el tipo seleccionado NO está, lo reseteamos
        setTipo((prev) => (tipos.includes(prev) ? prev : null));
      } catch (e) {
        if (!alive) return;
        setErr(e);
      } finally {
        if (!alive) return;
        setLoadingComplejo(false);
      }
    })();
    return () => { alive = false; };
  }, [complejoId]);

  // 🔹 Horarios por tipo (solo del complejo; con fallback por tipo/genérico)
  useEffect(() => {
    if (!tipo || !complejo) { setHorasOpciones([]); setHora(''); return; }
    const list = horasParaTipo({ complejo, tipo });
    const ordered = uniqSortedHHMM(list);
    setHorasOpciones(ordered);
    if (hora && !ordered.includes(normHHMM(hora))) setHora('');
  }, [tipo, complejo]);

  const puedeBuscar = useMemo(() => !!tipo && !!fecha && !!hora && !!complejo?.id, [tipo, fecha, hora, complejo]);

  // 🔹 Calcular disponibilidad del complejo actual
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!puedeBuscar) { setResult(null); return; }
      try {
        setLoading(true);
        const totalTipo = (complejo.canchas && typeof complejo.canchas[tipo] === 'number')
          ? complejo.canchas[tipo]
          : (Array.isArray(complejo.tipos) && complejo.tipos.includes(tipo) ? 1 : 0);

        const count = await contarReservas({ complejoId: complejo.id, fecha, tipo, hora });
        const disponibles = Math.max(Number(totalTipo || 0) - Number(count || 0), 0);

        const priceNum = pickPriceForTipo(complejo, tipo);
        const priceLabel = priceNum != null ? formatArs(priceNum) : '';

        const row = {
          id: complejo.id,
          name: complejo.name || 'Sin nombre',
          address: complejo.address || '—',
          priceNum,
          priceLabel,
          disponibles,
          totalTipo: Number(totalTipo || 0),
        };
        if (!cancelled) setResult(row);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [puedeBuscar, complejo, tipo, fecha, hora]);

  const monthLabel = MONTHS_ES[parseYmd(fecha).getMonth()];

  const onSelectDay = (day) => {
    if (day.key === fecha) setDaysCollapsed((p) => !p);
    else { setFecha(day.key); setDaysCollapsed(true); }
  };

  if (loadingComplejo) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8, color: '#666' }}>Cargando complejo…</Text>
      </View>
    );
  }
  if (err || !complejo) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '800' }}>No pudimos cargar el complejo</Text>
        {!!err && <Text style={{ marginTop: 6, color: '#666' }}>{String(err?.message || err)}</Text>}
      </View>
    );
  }

  const Header = () => (
    <View>
      <Text style={styles.title}>{complejo.name || 'Complejo'}</Text>
      {!!complejo.address && <Text style={{ color: '#666', marginBottom: 10 }}>{complejo.address}</Text>}

      <Text style={styles.label}>Tipo de cancha</Text>
      <View style={styles.row}>
        {tiposOpciones.map((t) => {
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

      {!(!!tipo && !!fecha && !!hora) && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>
            Completá tipo, fecha y hora para ver disponibilidad.
          </Text>
        </View>
      )}
    </View>
  );

  const renderCard = () => {
    if (!result || !tipo || !fecha || !hora) return null;

    const disponible = result.disponibles > 0;
    const priceLabelBase = result.priceLabel || '';

    // ✅ Mostrar precio con comisión aplicada (máximo entre 8% del total y $3000)
    const priceWithFeeLabel = (() => {
      const base = Number(result.priceNum ?? 0);
      if (!base) return priceLabelBase;
      const pct = Math.round(base * 0.08);
      const fee = pct < 3000 ? 3000 : pct;
      const totalDisplay = Math.round(base + fee);
      try {
        return '$' + totalDisplay.toLocaleString('es-AR');
      } catch {
        return `$${totalDisplay}`;
      }
    })();

    return (
      <View style={styles.card}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>{result.name}</Text>
          {!!priceWithFeeLabel && <Text style={styles.price}>{priceWithFeeLabel}</Text>}
        </View>

        <Text style={styles.addr} numberOfLines={1}>{result.address}</Text>
        <View style={{ height: 8 }} />

        <Text style={[styles.badge, disponible ? styles.badgeOk : styles.badgeNo]}>
          {disponible
            ? `Cancha de ${tipo} disponible a las ${hora} hs`
            : `Sin disponibilidad de ${tipo} a las ${hora} hs`}
        </Text>

        {disponible && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Checkout', {
              complejoId: result.id,
              name: result.name,
              address: result.address,
              fecha,
              hora,
              tipo,
              price: priceLabelBase,          // base (para consistencia con lo que ya usás)
              priceNum: result.priceNum ?? null,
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
      data={[1]}               // lista dummy: mostramos Header + una card
      keyExtractor={() => 'one'}
      renderItem={() => renderCard()}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={<Header />}
      contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  label: { fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },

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

  dayStripSlot: { minHeight: 96, justifyContent: 'center' },

  centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 10 },

  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#eee',
    marginBottom: 100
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

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
