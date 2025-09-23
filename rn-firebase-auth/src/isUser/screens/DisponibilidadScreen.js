// src/isUser/screens/DisponibilidadScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { fetchComplejosActivos } from '../../services/complejos';
import { contarReservas } from '../../services/reservas';
import { Calendar, LocaleConfig } from 'react-native-calendars';

const TIPO_OPCIONES = [5, 6, 7, 11];

// ---- Locale español para el calendario ----
LocaleConfig.locales['es'] = {
  monthNames: [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
  ],
  monthNamesShort: [
    'Ene.','Feb.','Mar.','Abr.','May.','Jun.',
    'Jul.','Ago.','Sep.','Oct.','Nov.','Dic.'
  ],
  dayNames: [
    'Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'
  ],
  dayNamesShort: ['Do.','Lu.','Ma.','Mi.','Ju.','Vi.','Sa.'],
  today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

// util: hoy en formato YYYY-MM-DD
function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// util
const uniqSorted = (arr) => Array.from(new Set(arr)).sort();

export default function DisponibilidadScreen() {
  const [tipo, setTipo] = useState(null);
  const [fecha, setFecha] = useState(todayStr()); // por defecto hoy
  const [hora, setHora] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const [complejos, setComplejos] = useState([]);
  const [horasOpciones, setHorasOpciones] = useState([]);
  const [resultados, setResultados] = useState([]);

  // Prefetch complejos para armar horas por tipo
  useEffect(() => {
    (async () => {
      const rows = await fetchComplejosActivos();
      setComplejos(rows);
    })();
  }, []);

  // Recalcular horas cuando cambia el tipo o los complejos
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

  // Ejecutar búsqueda automáticamente cuando hay tipo+fecha+hora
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
    return () => { cancelled = true; };
  }, [puedeBuscar, tipo, fecha, hora, complejos]);

  // ---------- UI helpers ----------
  const Header = () => (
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

      {/* Calendario (desde hoy en adelante) */}
      <Text style={[styles.label, { marginTop: 6 }]}>Fecha</Text>
      <Calendar
        style={styles.calendar}
        onDayPress={(day) => {
          setFecha(day.dateString);
        }}
        markedDates={{
          [fecha]: {
            selected: true,
            selectedColor: '#0a7',
            selectedTextColor: '#fff',
          },
        }}
        minDate={todayStr()}
        enableSwipeMonths
        hideExtraDays
        firstDay={1}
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

  calendar: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 8,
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
