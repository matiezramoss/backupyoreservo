// src/isAdmin/screens/AdminReservasScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { crearReservaAdmin, listenCupos, dateToISO } from '../../services/reservas';

const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => { const m = String(h).match(/^(\d{1,2}):(\d{2})$/); return m ? `${pad2(+m[1])}:${m[2]}` : h; };
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());
const phoneOk = (t) => String(t || '').replace(/\D/g, '').length >= 7;

const HORAS = ['00:00','01:00','02:00','03:00','04:00','05:00','06:00','07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];

async function resolveComplexIdFromUser() {
  const me = await getDoc(doc(db, 'users', auth.currentUser.uid));
  if (me.exists()) {
    const u = me.data() || {};
    if (u.isAdmin === true && Array.isArray(u.adminOf) && u.adminOf.length > 0) return String(u.adminOf[0]);
  }
  return null;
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

  const [ocupadosMap, setOcupadosMap] = useState({});
  const listenersRef = useRef([]);

  const formOK = emailOk(form.email) && form.nombre.trim().length >= 2 && phoneOk(form.telefono);

  useEffect(() => {
    if (complexId) return;
    let alive = true;
    (async () => { setResolving(true); const id = await resolveComplexIdFromUser(); if (alive) { setComplexId(id); setResolving(false); } })();
    return () => { alive = false; };
  }, [complexId]);

  useEffect(() => {
    if (!complexId) return;
    let alive = true;
    (async () => { const snap = await getDoc(doc(db, 'complejos', complexId)); if (alive) setComplejo(snap.exists() ? { id: snap.id, ...snap.data() } : null); })();
    return () => { alive = false; };
  }, [complexId]);

  useEffect(() => {
    listenersRef.current.forEach((u) => { try { u(); } catch {} });
    listenersRef.current = [];
    if (!complexId) return;
    HORAS.forEach((h) => {
      const { unsubscribe } = listenCupos({
        complejoId: complexId, fecha: fechaISO, tipo, hora: h,
        onChange: (ocupados) => setOcupadosMap((prev) => ({ ...prev, [h]: ocupados })),
      });
      listenersRef.current.push(unsubscribe);
    });
    return () => { listenersRef.current.forEach((u) => { try { u(); } catch {} }); listenersRef.current = []; };
  }, [complexId, fechaISO, tipo]);

  const capacidadTipo = useMemo(() => {
    if (!complejo || !complejo.canchas) return 0;
    const v = complejo.canchas?.[String(tipo)] ?? complejo.canchas?.[tipo] ?? 0;
    return Number(v) || 0;
  }, [complejo, tipo]);

  const disponibles = (h) => Math.max(0, (Number(capacidadTipo) || 0) - Number(ocupadosMap[h] || 0));
  const canCreateAt = (h) => disponibles(h) > 0 && formOK;

  const onCreate = async (hora) => {
    try {
      if (!complexId) throw new Error('Falta complejo');
      if (!formOK) {
        setTouched({ email: true, nombre: true, telefono: true });
        Alert.alert('Datos incompletos', 'Completá email, nombre y teléfono.');
        return;
      }
      if (!canCreateAt(hora)) { Alert.alert('Sin cupo', 'No hay disponibilidad en ese horario.'); return; }

      await crearReservaAdmin({
        complejoId: complexId, fecha: fechaISO, tipo, hora, userId: null,
        meta: { fullName: form.nombre.trim(), phone: form.telefono.trim(), email: form.email.trim().toLowerCase() },
      });

      // ✅ Aviso de creación exitosa
      Alert.alert('Reserva creada', `Se creó la reserva F${tipo} para ${hora} el ${fechaISO}.`);

      // (opcional) podés limpiar campos si querés:
      // setForm({ email: '', nombre: '', telefono: '' });

    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  if (resolving || (complexId && !complejo)) return (
    <View style={s.center}>
      <ActivityIndicator />
      <Text style={s.muted}>Cargando…</Text>
    </View>
  );
  if (!complexId) return (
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
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        {[5,6,7,11].map((t) => (
          <TouchableOpacity key={t} onPress={() => setTipo(t)} style={[s.tab, tipo===t && s.tabActive]}>
            <Text style={[s.tabTxt, tipo===t && s.tabTxtActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Fechas (hoy ±) */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {[-1,0,1,2,3,4,5].map((off) => {
          const d = new Date(); d.setDate(d.getDate()+off);
          const iso = dateToISO(d);
          const label = `${['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][d.getDay()]} ${pad2(d.getDate())}/${pad2(d.getMonth()+1)}`;
          const active = fechaISO===iso;
          return (
            <TouchableOpacity key={off} onPress={() => setFechaISO(iso)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipTxt, active && s.chipTxtActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Inputs requeridos */}
      <View style={{ gap: 6, marginBottom: 8 }}>
        <TextInput
          style={[s.input, emailErr && s.inputErr]}
          placeholder="Email del jugador*"
          value={form.email}
          onBlur={() => setTouched((p)=>({...p,email:true}))}
          onChangeText={(v)=>setForm((p)=>({...p,email:v}))}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {emailErr && <Text style={s.errMsg}>Ingresá un email válido</Text>}

        <TextInput
          style={[s.input, nombreErr && s.inputErr]}
          placeholder="Nombre y apellido*"
          value={form.nombre}
          onBlur={() => setTouched((p)=>({...p,nombre:true}))}
          onChangeText={(v)=>setForm((p)=>({...p,nombre:v}))}
        />
        {nombreErr && <Text style={s.errMsg}>Nombre requerido (mín. 2 caracteres)</Text>}

        <TextInput
          style={[s.input, telErr && s.inputErr]}
          placeholder="Teléfono*"
          value={form.telefono}
          onBlur={() => setTouched((p)=>({...p,telefono:true}))}
          onChangeText={(v)=>setForm((p)=>({...p,telefono:v}))}
          keyboardType="phone-pad"
        />
        {telErr && <Text style={s.errMsg}>Teléfono inválido</Text>}
      </View>

      <Text style={s.cap}>Capacidad cancha de {tipo}: {capacidadTipo} disponibles</Text>

      <FlatList
        data={HORAS}
        keyExtractor={(h)=>h}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item: hora }) => {
          const disp = disponibles(hora);
          const enabled = canCreateAt(hora);
          return (
            <View style={s.rowSlot}>
              <Text style={s.hora}>{hora}</Text>
              <View style={s.badgeFree}><Text style={s.badgeFreeTxt}>{disp > 0 ? `Libre (${disp})` : 'Completo'}</Text></View>
              <TouchableOpacity disabled={!enabled} onPress={() => onCreate(hora)} style={[s.btnCreate, !enabled && s.btnCreateDisabled]}>
                <Text style={s.btnCreateTxt}>+ Crear</Text>
              </TouchableOpacity>
            </View>
          );
        }}
        contentContainerStyle={{ paddingVertical: 8 }}
      />

      {!formOK && (
        <Text style={{ marginTop: 8, color: '#b00', fontWeight: '700' }}>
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
  tab: { borderWidth:1,borderColor:'#0a7',borderRadius:999,paddingHorizontal:10,paddingVertical:6 },
  tabActive: { backgroundColor:'#0a7' },
  tabTxt: { color:'#0a7', fontWeight:'800' },
  tabTxtActive: { color:'#fff' },

  chip: { borderWidth:1,borderColor:'#ccc',borderRadius:12,paddingHorizontal:10,paddingVertical:6, backgroundColor:'#fff' },
  chipActive: { backgroundColor:'#2aa26d', borderColor:'#2aa26d' },
  chipTxt: { color:'#444', fontWeight:'700' },
  chipTxtActive: { color:'#fff' },

  input: { height:44, borderWidth:1, borderColor:'#ddd', borderRadius:10, paddingHorizontal:12, backgroundColor:'#fff' },
  inputErr: { borderColor: '#e88' },
  errMsg: { color: '#b00', marginTop: 2 },

  cap: { color:'#666', marginTop:4, marginBottom:8 },

  rowSlot: { flexDirection:'row', alignItems:'center', gap:12, backgroundColor:'#fff', borderRadius:16, borderWidth:1, borderColor:'#eee', padding:12 },
  hora: { fontWeight:'900', color:'#111', width:64 },

  badgeFree: { flex:1, backgroundColor:'#eaf7ee', borderRadius:24, alignItems:'center', justifyContent:'center', height:44 },
  badgeFreeTxt: { color:'#2aa26d', fontWeight:'900' },

  btnCreate: { backgroundColor:'#2aa26d', paddingHorizontal:14, paddingVertical:10, borderRadius:12 },
  btnCreateDisabled: { backgroundColor:'#9fcfb6' },
  btnCreateTxt: { color:'#fff', fontWeight:'900' },

  center: { flex:1, alignItems:'center', justifyContent:'center', gap:8 },
  muted: { color:'#666' },
  error: { color:'#b00', fontWeight:'800' },
});
