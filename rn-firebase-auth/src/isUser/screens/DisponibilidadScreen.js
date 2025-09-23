// src/isUser/screens/DisponibilidadScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { fetchComplejosActivos } from '../../services/complejos';
import { contarReservas } from '../../services/reservas';

const TIPO_OPCIONES = [5, 6, 7, 11];

// ---- Constantes de idioma ----
const MONTHS_ES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
];
const DAYS_ES = [
  'Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'
];

// util: hoy en formato YYYY-MM-DD
function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// util: array de días a partir de hoy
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

// util: orden ascendente de horas
const uniqSorted = (arr) =>
  Array.from(new Set(arr)).sort((a, b) => {
    const [ha, ma = 0] = a.split(':').map(Number);
    const [hb, mb = 0] = b.split(':').map(Number);
    return ha === hb ? ma - mb : ha - hb;
  });

// helper para sacar el mes desde la fecha seleccionada (YYYY-MM-DD)
const monthFromDateStr = (dateStr) => {
  const d = new Date(dateStr);
  return MONTHS_ES[d.getMonth()];
};

// ---- Item visual para un día del carrusel ----
function DayItem({ item, selected, onPress }) {
  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      style={[styles.dayCard, selected && styles.dayCardActive]}
      activeOpacity={0.9}
    >
      <Text style={[styles.dayMonth, selected && styles.dayMonthActive]}>
        {item.dayName}
      </Text>

      <Text style={[styles.dayNumber, selected && styles.dayNumberActive]}>
        {String(item.dayNum).padStart(2, '0')}
      </Text>

      {item.isToday && !selected && <Text style={styles.hoyPill}>Hoy</Text>}
    </TouchableOpacity>
  );
}

export default function DisponibilidadScreen() {
  const [tipo, setTipo] = useState(null);
  const [fecha, setFecha] = useState(todayStr()); // por defecto hoy
  const [hora, setHora] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const [complejos, setComplejos] = useState([]);
  const [horasOpciones, setHorasOpciones] = useState([]);
  const [resultados, setResultados] = useState([]);

  // ✅ Memo del carrusel y ref para controlar el scroll
  const diasMemo = useMemo(() => getNextDays(14), []);
  const daysRef = useRef(null);

  // Al cambiar la fecha, recentrar el carrusel sobre el ítem seleccionado
  useEffect(() => {
    const index = diasMemo.findIndex((d) => d.key === fecha);
    if (index >= 0 && daysRef.current?.scrollToIndex) {
      // esperar al frame siguiente para evitar conflictos con remounts
      requestAnimationFrame(() => {
        try {
          daysRef.current.scrollToIndex({
            index,
            animated: true,
            viewPosition: 0.3, // ~30% desde la izquierda
          });
        } catch (_) {
          // si aún no midió, un fallback sincrónico
        }
      });
    }
  }, [fecha, diasMemo]);

  // Prefetch complejos
  useEffect(() => {
    (async () => {
      const rows = await fetchComplejosActivos();
      setComplejos(rows);
    })();
  }, []);

  // Recalcular horas cuando cambia el tipo
  useEffect(() => {
    if (!tipo) {
      setHorasOpciones([]);
      setHora('');
      return;
    }
    const all = [];
    for (const c of complejos) {
      const hb = c?.horariosBase?.[String(tipo)];
      if (Array.isArray(hb)) all.push(...hb);
    }
    const fallback =
      all.length === 0
        ? [
            '08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00',
            '16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'
          ]
        : all;

    const ordered = uniqSorted(fallback);
    setHorasOpciones(ordered);
    if (hora && !ordered.includes(hora)) setHora('');
  }, [tipo, complejos]);

  const puedeBuscar = useMemo(() => !!tipo && !!fecha && !!hora, [tipo, fecha, hora]);

  // Ejecutar búsqueda automáticamente
  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!puedeBuscar) {
        setResultados([]);
        setErr(null);
        setLoading(false);
        return;
      }

      try {
        setErr(null);
        setLoading(true);

        const candidatos = complejos.filter(
          (c) => Array.isArray(c.tipos) && c.tipos.includes(tipo)
        );

        const checks = await Promise.all(
          candidatos.map(async (c) => {
            const totalTipo =
              c.canchas && typeof c.canchas[tipo] === 'number'
                ? c.canchas[tipo]
                : c.tipos.includes(tipo)
                ? 1
                : 0;

            const count = await contarReservas({ complejoId: c.id, fecha, tipo, hora });
            const disponibles = Math.max(totalTipo - count, 0);

            return {
              id: c.id,
              name: c.name || 'Sin nombre',
              address: c.address || '—',
              phone: c.phone || '',
              photoUrl: c.photoUrl || '',
              disponibles,
              totalTipo,
            };
          })
        );

        if (!cancelled) {
          setResultados(checks.sort((a, b) => b.disponibles - a.disponibles));
        }
      } catch (e) {
        if (!cancelled) setErr(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [puedeBuscar, tipo, fecha, hora, complejos]);

  // ---------- UI helpers ----------
  const Header = () => {
    const monthLabel = monthFromDateStr(fecha);

    return (
      <View>
        <Text style={styles.title}>Buscar disponibilidad</Text>

        {/* Tipo (chips toggleables) */}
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

        {/* Carrusel horizontal de días */}
        <Text style={[styles.label, { marginTop: 6 }]}>{`Fecha — ${monthLabel}`}</Text>
        <FlatList
          ref={daysRef}
          horizontal
          data={diasMemo}                  // estable
          keyExtractor={(it) => it.key}
          renderItem={({ item }) => (
            <DayItem
              item={item}
              selected={fecha === item.key}
              onPress={(day) => setFecha(day.key)}
            />
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          // ayuda a scrollToIndex a calcular offsets sin medir
          getItemLayout={(_, index) => ({
            length: 80,                // alto/alto no importa, usamos ancho aprox.
            offset: (80 + 8) * index,  // width(≈70) + gap(8) ≈ 78/80
            index,
          })}
          initialNumToRender={14}
        />

        {/* Horas (chips toggleables) */}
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

        {/* Estado de carga / errores */}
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
        {!loading && resultados.length === 0 && puedeBuscar && (
          <View style={styles.centerMsg}>
            <Text style={{ color: '#666', textAlign: 'center' }}>
              Sin resultados para tu búsqueda.
            </Text>
          </View>
        )}
        {!puedeBuscar && (
          <View style={styles.centerMsg}>
            <Text style={{ color: '#666', textAlign: 'center' }}>
              Completá tipo, fecha y hora para ver disponibilidad.
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderItem = ({ item }) => {
    const disponible = item.disponibles > 0;
    return (
      <View style={styles.card}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
        <View style={{ height: 8 }} />
        <Text style={[styles.badge, disponible ? styles.badgeOk : styles.badgeNo]}>
          {disponible
            ? `Cancha de ${tipo} disponible a las ${hora} hs`
            : `Sin disponibilidad de ${tipo} a las ${hora} hs`}
        </Text>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '700', color: '#333' },
  chipTextActive: { color: '#fff' },

  dayCard: {
    width: 70,
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayCardActive: {
    backgroundColor: '#0a7',
    borderColor: '#0a7',
  },
  dayMonth: { fontSize: 13, color: '#333', marginBottom: 4 },
  dayMonthActive: { color: '#fff' },
  dayNumber: { fontSize: 20, fontWeight: '800', color: '#333' },
  dayNumberActive: { color: '#fff' },
  hoyPill: {
    position: 'absolute',
    bottom: 4,
    fontSize: 10,
    color: '#0a7',
    fontWeight: '700',
  },

  centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 10 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  name: { fontWeight: '800', marginBottom: 4 },
  addr: { color: '#555' },

  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: '700',
  },
  badgeOk: { backgroundColor: '#eefaf5', color: '#0a7' },
  badgeNo: { backgroundColor: '#fde7e7', color: '#b00020' },
});
