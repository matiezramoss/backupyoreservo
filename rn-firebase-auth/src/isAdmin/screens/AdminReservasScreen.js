import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { collection, doc, getDoc, addDoc, onSnapshot, query, where, serverTimestamp, getDocs, limit } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { signOut } from 'firebase/auth';

const ACCENT = '#0a7';
const pad2 = (n) => String(n).padStart(2, '0');
const dateToISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const isValidTipo = (t) => [5, 6, 7, 11].includes(Number(t));
const toTrim = (v) => String(v ?? '').trim();
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  const hh = pad2(Number(m[1]));
  return `${hh}:${m[2]}`;
};

async function crearReservaComoAdmin({
  complexId,
  fechaISO,
  tipo,
  hora,
  userId,
  price,
  estado = 'confirmada',
  channel = 'admin',
  fullName,
  telefono,
  email,
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('No hay usuario logueado');
  if (!complexId) throw new Error('complexId requerido');

  const horaNorm = normalizeHora(hora);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) throw new Error('Fecha inválida (YYYY-MM-DD)');
  if (!/^\d{2}:\d{2}$/.test(horaNorm)) throw new Error('Hora inválida');
  const tipoN = Number(tipo);
  if (!isValidTipo(tipoN)) throw new Error('Tipo inválido (5/6/7/11)');

  const key = `${fechaISO}|${tipoN}|${horaNorm}`;
  const payload = {
    key,
    fecha: fechaISO,
    tipo: tipoN,
    hora: horaNorm,
    userId: toTrim(userId) || uid,
    estado,
    createdAt: serverTimestamp(),
    createdBy: uid,
    channel,
    ...(price !== undefined && price !== null && price !== '' ? { price } : {}),
    ...(toTrim(fullName) ? { fullName: toTrim(fullName), nombre: toTrim(fullName) } : {}),
    ...(toTrim(telefono) ? { telefono: toTrim(telefono), phone: toTrim(telefono) } : {}),
    ...(toTrim(email) ? { email: toTrim(email) } : {}),
  };

  const colRef = collection(db, 'complejos', complexId, 'reservas');
  await addDoc(colRef, payload);
}

function useDays(count = 14) {
  return useMemo(() => {
    const out = [];
    const now = new Date();
    for (let i = 0; i < count; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      out.push({
        iso: dateToISO(d),
        label: `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
        dow: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()],
      });
    }
    return out;
  }, [count]);
}

function DayCarousel({ valueISO, onChange }) {
  const days = useDays(14);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
      {days.map((d) => {
        const active = d.iso === valueISO;
        return (
          <TouchableOpacity key={d.iso} onPress={() => onChange(d.iso)} style={[styles.pill, active && styles.pillActive]}>
            <Text style={[styles.pillDow, active && styles.pillDowActive]}>{d.dow}</Text>
            <Text style={[styles.pillDate, active && styles.pillDateActive]}>{d.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function AdminReservasScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { complexId: complexIdParam, initialDateISO, initialTipo } = route.params || {};

  const [complexId, setComplexId] = useState(complexIdParam || null);
  const [resolviendoCX, setResolviendoCX] = useState(false);

  const [loading, setLoading] = useState(true);
  const [complejo, setComplejo] = useState(null);

  const [fecha, setFecha] = useState(() => (typeof initialDateISO === 'string' ? initialDateISO : dateToISO(new Date())));
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [price, setPrice] = useState('');

  const [tipo, setTipo] = useState(initialTipo || 5);
  const [reservas, setReservas] = useState(null);

  useEffect(() => {
    const safeBack = () => {
      const state = navigation.getState();
      const canBack = navigation.canGoBack() && state?.index > 0;
      if (canBack) navigation.goBack();
      else navigation.navigate('AdminHome');
    };

    navigation.setOptions({
      title: 'Reservas',
      headerLeft: () => (
        <TouchableOpacity onPress={safeBack}>
          <Text style={{ color: ACCENT, fontWeight: '800' }}>{'‹  Panel'}</Text>
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            try { await signOut(auth); } catch (e) {
              Alert.alert('No pudimos salir', e?.message || 'Intentá de nuevo');
            }
          }}
        >
          <Text style={{ fontWeight: '800' }}>Salir</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (complexId || !uid) return;
    (async () => {
      try {
        setResolviendoCX(true);
        const qAdmin = query(collection(db, 'complejos'), where('adminUids', 'array-contains', uid), limit(1));
        const s1 = await getDocs(qAdmin);
        if (!s1.empty) { setComplexId(s1.docs[0].id); return; }
        const qFirst = query(collection(db, 'complejos'), limit(1));
        const s2 = await getDocs(qFirst);
        if (!s2.empty) { setComplexId(s2.docs[0].id); return; }
        Alert.alert('Sin complejo', 'Tu usuario no está asociado a ningún complejo.');
      } catch (e) {
        console.error('resolver complexId', e);
        Alert.alert('Error', e?.message || 'No se pudo asociar tu complejo.');
      } finally {
        setResolviendoCX(false);
      }
    })();
  }, [complexId]);

  useEffect(() => {
    if (!complexId) { setLoading(false); return; }
    (async () => {
      try {
        setLoading(true);
        const snap = await getDoc(doc(db, 'complejos', complexId));
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() };
          setComplejo(data);
          const tipos = Array.isArray(data.tipos) ? data.tipos.map(Number) : [];
          if (tipos.length && !tipos.includes(Number(tipo))) setTipo(tipos[0]);
        } else {
          setComplejo(null);
        }
      } catch (e) {
        console.error('get complejo', e);
        Alert.alert('Error', e?.message || 'No se pudo cargar el complejo');
      } finally {
        setLoading(false);
      }
    })();
  }, [complexId]);

  useEffect(() => {
    if (!complexId || !isValidTipo(tipo) || !fecha) return;
    const qref = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '==', fecha),
      where('tipo', '==', Number(tipo))
    );
    const unsub = onSnapshot(qref, (sn) => {
      const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      arr.sort((a, b) => String(normalizeHora(a.hora)).localeCompare(String(normalizeHora(b.hora))));
      setReservas(arr);
    }, (err) => {
      Alert.alert('Error', err?.message || 'No se pudo cargar reservas');
    });
    return unsub;
  }, [complexId, fecha, tipo]);

  const horarios = useMemo(() => {
    const map = complejo?.horariosBase || {};
    const arr =
      Array.isArray(map?.[String(tipo)]) ? map[String(tipo)] :
      Array.isArray(map?.[Number(tipo)]) ? map[Number(tipo)] : [];
    return [...arr].map(normalizeHora).sort();
  }, [complejo, tipo]);

  const capacidad = useMemo(() => {
    const can = complejo?.canchas || {};
    return Number(can?.[String(tipo)] ?? 0);
  }, [complejo, tipo]);

  const countByHora = useMemo(() => {
    const m = {};
    if (Array.isArray(reservas)) {
      reservas.forEach((r) => {
        const h = normalizeHora(r.hora);
        m[h] = (m[h] || 0) + 1;
      });
    }
    return m;
  }, [reservas]);

  const onCrear = useCallback(async (horaRaw) => {
    try {
      if (!complexId) throw new Error('Falta complexId');
      if (!isValidTipo(tipo)) throw new Error('Tipo inválido (5/6/7/11)');
      const hora = normalizeHora(horaRaw);
      if (!/^\d{2}:\d{2}$/.test(hora)) throw new Error('Hora inválida');

      const uidDestino = auth.currentUser?.uid;
      const ocupadas = countByHora[hora] || 0;
      if (ocupadas >= capacidad) {
        Alert.alert('Sin cupo', 'Ya no hay disponibilidad en ese horario.');
        return;
      }

      await crearReservaComoAdmin({
        complexId,
        fechaISO: fecha,
        tipo,
        hora,
        userId: uidDestino,
        price: price !== '' ? (isNaN(Number(price)) ? String(price) : Number(price)) : undefined,
        estado: 'confirmada',
        channel: 'admin',
        fullName: nombre,
        telefono,
        email,
      });

      Alert.alert('Reserva creada', `Tipo ${tipo} • ${fecha} ${hora}`);
      // opcional limpiar:
      // setEmail(''); setNombre(''); setTelefono(''); setPrice('');
    } catch (e) {
      console.error('crear', e);
      Alert.alert('Error', e?.message || 'No se pudo crear la reserva');
    }
  }, [complexId, fecha, tipo, price, capacidad, countByHora, nombre, telefono, email]);

  if ((loading && !complejo) || resolviendoCX) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>{resolviendoCX ? 'Asociando tu complejo…' : 'Cargando…'}</Text>
      </View>
    );
  }

  if (!complexId || !complejo) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '800' }}>No se encontró el complejo.</Text>
      </View>
    );
  }

  const tiposArr = Array.isArray(complejo.tipos) ? complejo.tipos.map(Number) : [5, 6, 7, 11];

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tiposRow}>
        {tiposArr.map((t) => {
          const active = Number(t) === Number(tipo);
          return (
            <TouchableOpacity key={String(t)} onPress={() => setTipo(Number(t))} style={[styles.tipoPill, active && styles.tipoPillActive]}>
              <Text style={[styles.tipoPillTxt, active && styles.tipoPillTxtActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ marginTop: 4, marginBottom: 8 }}>
        <Text style={[styles.label, { marginLeft: 12 }]}>Fecha</Text>
        <DayCarousel valueISO={fecha} onChange={setFecha} />
      </View>

      <View style={{ paddingHorizontal: 12 }}>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email del jugador*" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
        <TextInput value={nombre} onChangeText={setNombre} placeholder="Nombre y apellido*" style={styles.input} />
        <TextInput value={telefono} onChangeText={setTelefono} placeholder="Teléfono*" style={styles.input} keyboardType="phone-pad" />
        <Text style={{ color: '#666', marginTop: 4 }}>
          Capacidad cancha de {tipo}:{' '}<Text style={{ fontWeight: '800' }}>{capacidad}</Text> disponibles
        </Text>
      </View>

      <FlatList
        data={horarios}
        keyExtractor={(h) => h}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item: hora }) => {
          const ocupadas = countByHora[hora] || 0;
          const restantes = Math.max(capacidad - ocupadas, 0);
          const ocupado = restantes === 0;
          return (
            <View style={styles.slotRow}>
              <Text style={styles.slotHora}>{hora}</Text>
              <View style={[styles.slotStatus, ocupado ? styles.slotOcupado : styles.slotLibre]}>
                <Text style={[styles.slotStatusTxt, ocupado ? styles.slotOcupadoTxt : styles.slotLibreTxt]}>
                  {ocupado ? 'Ocupado' : `Libre (${restantes})`}
                </Text>
              </View>
              <TouchableOpacity style={[styles.btnCrear, ocupado && { opacity: 0.4 }]} disabled={ocupado} onPress={() => onCrear(hora)}>
                <Text style={styles.btnCrearTxt}>+ Crear</Text>
              </TouchableOpacity>
            </View>
          );
        }}
        ListEmptyComponent={<View style={styles.center}><Text style={{ color: '#666' }}>No hay horarios para este tipo.</Text></View>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  tiposRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, marginBottom: 8 },
  tipoPill: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#f0f3f5' },
  tipoPillActive: { backgroundColor: ACCENT },
  tipoPillTxt: { fontWeight: '800', color: '#333' },
  tipoPillTxtActive: { color: '#fff' },

  pill: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3e3e3', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' },
  pillActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  pillDow: { fontSize: 11, color: '#666', fontWeight: '700' },
  pillDowActive: { color: '#fff' },
  pillDate: { fontSize: 14, fontWeight: '900', color: '#111' },
  pillDateActive: { color: '#fff' },

  label: { fontWeight: '700' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3e3e3', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8 },

  slotRow: { padding: 10, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e8ecef', flexDirection: 'row', alignItems: 'center', gap: 10 },
  slotHora: { width: 56, fontWeight: '900', color: '#111' },

  slotStatus: { flex: 1, paddingVertical: 10, borderRadius: 999, alignItems: 'center' },
  slotLibre: { backgroundColor: '#e8f6ee' },
  slotLibreTxt: { color: ACCENT, fontWeight: '800' },
  slotOcupado: { backgroundColor: '#eee' },
  slotOcupadoTxt: { color: '#999', fontWeight: '800' },

  btnCrear: { paddingVertical: 10, paddingHorizontal: 12, backgroundColor: ACCENT, borderRadius: 12 },
  btnCrearTxt: { color: '#fff', fontWeight: '800' },
});
