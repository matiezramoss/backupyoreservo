// src/isAdmin/screens/AdminReservasScreen.js
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { crearReservaAdmin, dateToISO, listenCupos } from '../../services/reservas';

const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  return m ? `${pad2(+m[1])}:${m[2]}` : h;
};
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());
const phoneOk = (t) => String(t || '').replace(/\D/g, '').length >= 7;

// ⚠️ YA NO USAMOS HORAS HARDCODEADAS

async function resolveComplexIdFromUser() {
  const me = await getDoc(doc(db, 'users', auth.currentUser.uid));
  if (me.exists()) {
    const u = me.data() || {};
    if (u.isAdmin === true && Array.isArray(u.adminOf) && u.adminOf.length > 0) {
      return String(u.adminOf[0]);
    }
  }
  return null;
}

/* ==========================================================
 * Mini-almanaque: paginado por semanas (7 días por página)
 * ========================================================== */
const DAYS_AHEAD = 60;
const DOW = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function buildDaysFromToday(maxAhead = DAYS_AHEAD) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 0; i <= maxAhead; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push({
      iso: dateToISO(d),
      labelTop: DOW[d.getDay()],
      labelBottom: `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
    });
  }
  return days;
}

function WeekPager({ valueISO, onChange }) {
  const weeks = useMemo(() => chunk(buildDaysFromToday(), 7), []);
  const initialIndex = useMemo(() => {
    const idx = weeks.findIndex((w) => w.some((d) => d.iso === valueISO));
    return idx >= 0 ? idx : 0;
  }, [weeks, valueISO]);

  const [page, setPage] = useState(initialIndex);

  useEffect(() => {
    const idx = weeks.findIndex((w) => w.some((d) => d.iso === valueISO));
    if (idx >= 0 && idx !== page) setPage(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueISO]);

  const goPrev = () => setPage((p) => Math.max(0, p - 1));
  const goNext = () => setPage((p) => Math.min(weeks.length - 1, p + 1));

  const days = weeks[page] || [];

  return (
    <View style={s.calWrapper}>
      <TouchableOpacity onPress={goPrev} disabled={page === 0} style={[s.navBtn, page === 0 && s.navBtnDisabled]}>
        <Text style={s.navBtnTxt}>‹</Text>
      </TouchableOpacity>

      <FlatList
        data={days}
        keyExtractor={(d) => d.iso}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 6 }}
        renderItem={({ item }) => {
          const active = item.iso === valueISO;
          return (
            <TouchableOpacity
              onPress={() => onChange?.(item.iso)}
              style={[s.day, active && s.dayActive]}
            >
              <Text style={[s.dayTop, active && s.dayTopActive]}>{item.labelTop}</Text>
              <Text style={[s.dayBottom, active && s.dayBottomActive]}>{item.labelBottom}</Text>
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity onPress={goNext} disabled={page >= weeks.length - 1} style={[s.navBtn, page >= weeks.length - 1 && s.navBtnDisabled]}>
        <Text style={s.navBtnTxt}>›</Text>
      </TouchableOpacity>
    </View>
  );
}
/* ========================================================== */

// normaliza horariosBase[tipo] a array de "HH:mm"
function normalizeHorariosLista(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.map((h) => normalizeHora(h)).filter(Boolean);
  if (typeof v === 'string') {
    return v
      .split(',')
      .map((x) => normalizeHora(x.trim()))
      .filter(Boolean);
  }
  return [];
}

export default function AdminReservasScreen({ route }) {
  const complexIdParam = route.params?.complexId || null;

  const [complexId, setComplexId] = useState(complexIdParam);
  const [resolving, setResolving] = useState(!complexIdParam);

  const [complejo, setComplejo] = useState(null);
  const [fechaISO, setFechaISO] = useState(dateToISO(new Date()));
  const [tipo, setTipo] = useState(5);
  const [form, setForm] = useState({ email: '', nombre: '', telefono: '' });
  const [touched, setTouched] = useState({ email: false, nombre: false, telefono: false });

  const [horarios, setHorarios] = useState([]); // ← NUEVO: horarios desde Firestore
  const [ocupadosMap, setOcupadosMap] = useState({});
  const listenersRef = useRef([]);

  const formOK = emailOk(form.email) && form.nombre.trim().length >= 2 && phoneOk(form.telefono);

  // Resuelve complexId desde el usuario admin si no vino por params
  useEffect(() => {
    if (complexId) return;
    let alive = true;
    (async () => {
      setResolving(true);
      const id = await resolveComplexIdFromUser();
      if (alive) {
        setComplexId(id);
        setResolving(false);
      }
    })();
    return () => { alive = false; };
  }, [complexId]);

  // Suscripción al doc del complejo (para tener horariosBase en vivo)
  useEffect(() => {
    if (!complexId) return;
    const ref = doc(db, 'complejos', complexId);
    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists()) {
        setComplejo(null);
        setHorarios([]);
        return;
      }
      const data = { id: snap.id, ...snap.data() };
      setComplejo(data);

      const base = data?.horariosBase || {};
      const key = String(tipo);
      const lista = normalizeHorariosLista(base[key]);

      // orden ascendente por hora (por si vienen desordenados)
      const sorted = [...lista].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      setHorarios(sorted);
    });

    return () => unsub();
  }, [complexId, tipo]);

  // listeners de cupos por CADA hora disponible (desde Firestore)
  useEffect(() => {
    // limpiar listeners previos
    listenersRef.current.forEach((u) => { try { u(); } catch {} });
    listenersRef.current = [];

    if (!complexId || horarios.length === 0) return;

    // Reinicio ocupadosMap para horas actuales
    setOcupadosMap({});

    horarios.forEach((h) => {
      const { unsubscribe } = listenCupos({
        complejoId: complexId,
        fecha: fechaISO,
        tipo,
        hora: h,
        onChange: (ocupados) =>
          setOcupadosMap((prev) => ({ ...prev, [h]: ocupados })),
      });
      listenersRef.current.push(unsubscribe);
    });

    return () => {
      listenersRef.current.forEach((u) => { try { u(); } catch {} });
      listenersRef.current = [];
    };
  }, [complexId, fechaISO, tipo, horarios]);

  const capacidadTipo = useMemo(() => {
    if (!complejo || !complejo.canchas) return 0;
    const v = complejo.canchas?.[String(tipo)] ?? complejo.canchas?.[tipo] ?? 0;
    return Number(v) || 0;
  }, [complejo, tipo]);

  const disponibles = (h) =>
    Math.max(0, (Number(capacidadTipo) || 0) - Number(ocupadosMap[h] || 0));
  const canCreateAt = (h) => disponibles(h) > 0 && formOK;

  const onCreate = async (hora) => {
    try {
      if (!complexId) throw new Error('Falta complejo');
      if (!formOK) {
        setTouched({ email: true, nombre: true, telefono: true });
        Alert.alert('Datos incompletos', 'Completá email, nombre y teléfono.');
        return;
      }
      if (!canCreateAt(hora)) {
        Alert.alert('Sin cupo', 'No hay disponibilidad en ese horario.');
        return;
      }

      await crearReservaAdmin({
        complejoId: complexId,
        fecha: fechaISO,
        tipo,
        hora,
        userId: null,
        meta: {
          fullName: form.nombre.trim(),
          phone: form.telefono.trim(),
          email: form.email.trim().toLowerCase(),
        },
      });

      Alert.alert('Reserva creada', `Se creó la reserva F${tipo} para ${hora} el ${fechaISO}.`);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  if (resolving || (complexId && !complejo))
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={s.muted}>Cargando…</Text>
      </View>
    );

  if (!complexId)
    return (
      <View style={s.center}>
        <Text style={s.error}>Este usuario no administra ningún complejo.</Text>
      </View>
    );

  const emailErr = touched.email && !emailOk(form.email);
  const nombreErr = touched.nombre && form.nombre.trim().length < 2;
  const telErr = touched.telefono && !phoneOk(form.telefono);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {/* Tabs tipo */}
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 10 }}>
        {[5, 6, 7, 11].map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTipo(t)}
            style={[s.tab, tipo === t && s.tabActive]}
          >
            <Text style={[s.tabTxt, tipo === t && s.tabTxtActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ======= Almanaque semanal paginado ======= */}
      <WeekPager valueISO={fechaISO} onChange={setFechaISO} />

      {/* Inputs requeridos */}
      <View style={{ gap: 6, marginTop: 12, marginBottom: 8 }}>
        <TextInput
          style={[s.input, emailErr && s.inputErr]}
          placeholder="Email del jugador*"
          value={form.email}
          onBlur={() => setTouched((p) => ({ ...p, email: true }))}
          onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {emailErr && <Text style={s.errMsg}>Ingresá un email válido</Text>}

        <TextInput
          style={[s.input, nombreErr && s.inputErr]}
          placeholder="Nombre y apellido*"
          value={form.nombre}
          onBlur={() => setTouched((p) => ({ ...p, nombre: true }))}
          onChangeText={(v) => setForm((p) => ({ ...p, nombre: v }))}
        />
        {nombreErr && (
          <Text style={s.errMsg}>Nombre requerido (mín. 2 caracteres)</Text>
        )}

        <TextInput
          style={[s.input, telErr && s.inputErr]}
          placeholder="Teléfono*"
          value={form.telefono}
          onBlur={() => setTouched((p) => ({ ...p, telefono: true }))}
          onChangeText={(v) => setForm((p) => ({ ...p, telefono: v }))}
          keyboardType="phone-pad"
        />
        {telErr && <Text style={s.errMsg}>Teléfono inválido</Text>}
      </View>

      <Text style={s.cap}>
        Capacidad cancha de {tipo}: {capacidadTipo} disponibles
      </Text>

      {/* Lista dinámica de horarios desde Firestore */}
      {horarios.length === 0 ? (
        <View style={[s.center, { paddingVertical: 16 }]}>
          <Text style={s.muted}>
            No hay horarios configurados para cancha {tipo}.
          </Text>
        </View>
      ) : (
        <FlatList
          data={horarios}
          keyExtractor={(h) => h}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item: hora }) => {
            const disp = disponibles(hora);
            const enabled = canCreateAt(hora);
            return (
              <View style={s.rowSlot}>
                <Text style={s.hora}>{hora}</Text>
                <View style={s.badgeFree}>
                  <Text style={s.badgeFreeTxt}>
                    {disp > 0 ? `Libre (${disp})` : 'Completo'}
                  </Text>
                </View>
                <TouchableOpacity
                  disabled={!enabled}
                  onPress={() => onCreate(hora)}
                  style={[s.btnCreate, !enabled && s.btnCreateDisabled]}
                >
                  <Text style={s.btnCreateTxt}>+ Crear</Text>
                </TouchableOpacity>
              </View>
            );
          }}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}

      {!formOK && (
        <Text style={{ marginTop: 10, color: '#b00', fontWeight: '700', paddingBottom: 35 }}>
          Completá email, nombre y teléfono para habilitar la creación.
        </Text>
      )}
    </View>
  );
}

function Center({ text, error }) {
  return (
    <View style={s.center}>
      <ActivityIndicator />
      <Text style={[s.muted, error && { color: '#b00', fontWeight: '800' }]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  tab: {
    borderWidth: 1,
    borderColor: '#0a7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tabActive: { backgroundColor: '#0a7' },
  tabTxt: { color: '#0a7', fontWeight: '800' },
  tabTxtActive: { color: '#fff' },

  // ======= estilos WeekPager =======
  calWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  navBtnDisabled: {
    opacity: 0.35,
  },
  navBtnTxt: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2aa26d',
  },
  day: {
    width: 84,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e1e1e1',
    backgroundColor: '#fff',
    marginHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayActive: {
    backgroundColor: '#2aa26d',
    borderColor: '#2aa26d',
  },
  dayTop: { fontSize: 12, color: '#666', fontWeight: '700' },
  dayTopActive: { color: '#fff' },
  dayBottom: { fontSize: 14, color: '#222', fontWeight: '900' },
  dayBottomActive: { color: '#fff' },
  // ================================

  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },
  inputErr: { borderColor: '#e88' },
  errMsg: { color: '#b00', marginTop: 2 },

  cap: { color: '#666', marginTop: 4, marginBottom: 8 },

  rowSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
  },
  hora: { fontWeight: '900', color: '#111', width: 64 },

  badgeFree: {
    flex: 1,
    backgroundColor: '#eaf7ee',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
  },
  badgeFreeTxt: { color: '#2aa26d', fontWeight: '900' },

  btnCreate: { backgroundColor: '#2aa26d', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  btnCreateDisabled: { backgroundColor: '#9fcfb6' },
  btnCreateTxt: { color: '#fff', fontWeight: '900' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  error: { color: '#b00', fontWeight: '800' },
});
