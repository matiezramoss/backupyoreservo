// src/isAdmin/screens/AdminReservasScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, FlatList } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRoute } from '@react-navigation/native';
import {
  findMyAdminComplejoId,
  subscribeReservasByDate,
  createReservaAdmin,
  getComplejoOnce,
  capacidadTipo
} from '../../services/adminScope';

const TYPES = [5, 6, 7, 11];
const HOURS = Array.from({ length: 16 }, (_, i) => `${String(8 + i).padStart(2,'0')}:00`);

const fmtDate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);

export default function AdminReservasScreen() {
  const route = useRoute();
  const [complexId, setComplexId] = useState(route?.params?.complexId || null);

  const [date, setDate] = useState(new Date());
  const [tipo, setTipo] = useState(5);
  const [cx, setCx] = useState(null);

  // mapa: hora → count ocupadas
  const [countsByHour, setCountsByHour] = useState({});

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const dateStr = useMemo(() => fmtDate(date), [date]);

  useEffect(() => {
    (async () => {
      const id = complexId || await findMyAdminComplejoId();
      if (!id) {
        Alert.alert('Admin', 'Tu usuario no está asignado a ningún complejo (users.adminOf).');
        return;
      }
      setComplexId(id);
      const c = await getComplejoOnce(id);
      setCx(c);
    })();
  }, []);

  // suscripción a reservas del día → counts por hora
  useEffect(() => {
    if (!complexId) return;
    const unsub = subscribeReservasByDate(complexId, dateStr, (rows) => {
      const map = {};
      rows.forEach((r) => {
        if (Number(r.tipo) === Number(tipo)) {
          map[r.hora] = (map[r.hora] || 0) + 1;
        }
      });
      setCountsByHour(map);
    }, (err) => Alert.alert('Error', String(err?.message || err)));
    return () => unsub && unsub();
  }, [complexId, dateStr, tipo]);

  const cap = capacidadTipo(cx, tipo); // cuántas canchas existen de ese tipo
  const slots = useMemo(() => {
    return HOURS.map(h => {
      const ocupadas = countsByHour[h] || 0;
      const libres = Math.max(cap - ocupadas, 0);
      return { hora: h, ocupadas, libres, disponible: libres > 0 };
    });
  }, [countsByHour, cap]);

  const nextDay = () => setDate(d => addDays(d, 1));
  const prevDay = () => setDate(d => addDays(d, -1));

  const onCreate = async (hora) => {
    try {
      // validar disponibilidad runtime
      const ocupadas = countsByHour[hora] || 0;
      if (ocupadas >= cap) {
        Alert.alert('Sin cupo', 'No hay canchas disponibles en ese horario.');
        return;
      }
      await createReservaAdmin({
        complexId, fecha: dateStr, hora, tipo,
        email, name, phone,
        estado: 'confirmada'
      });
      setEmail(''); setName(''); setPhone('');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Reservas</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={s.iconBtn} onPress={prevDay}>
            <Ionicons name="chevron-back" size={18} color="#111" />
          </TouchableOpacity>
          <View style={s.dateBadge}><Text style={s.dateTxt}>{dateStr}</Text></View>
          <TouchableOpacity style={s.iconBtn} onPress={nextDay}>
            <Ionicons name="chevron-forward" size={18} color="#111" />
          </TouchableOpacity>
        </View>
      </View>

      {/* tipo chips */}
      <View style={{ paddingHorizontal: 14, marginBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TYPES.map(t => {
          const active = t === tipo;
          return (
            <TouchableOpacity key={t} onPress={() => setTipo(t)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipTxt, active && s.chipTxtActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Datos del jugador */}
      <View style={{ paddingHorizontal: 14, gap: 8, marginBottom: 8 }}>
        <TextInput style={s.input} placeholder="email (opcional)" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <TextInput style={s.input} placeholder="Nombre y apellido" value={name} onChangeText={setName} />
        <TextInput style={s.input} placeholder="Teléfono" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Text style={{ color: '#666' }}>Capacidad tipo {tipo}: {cap || 0}</Text>
      </View>

      {/* Grilla de horas */}
      <FlatList
        data={slots}
        keyExtractor={(it) => it.hora}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        contentContainerStyle={{ padding: 14, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const libre = item.disponible;
          return (
            <View style={s.row}>
              <Text style={s.hora}>{item.hora}</Text>
              <Text style={[s.badge, { backgroundColor: libre ? '#e9f8f0' : '#fdecea', color: libre ? '#0a7' : '#b42318' }]}>
                {libre ? `Libre (${item.libres})` : `Ocupado (${item.ocupadas}/${cap})`}
              </Text>
              <TouchableOpacity
                disabled={!libre}
                onPress={() => onCreate(item.hora)}
                style={[s.btnSmall, !libre && { opacity: 0.4 }]}
              >
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={s.btnTxt}>Crear</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, fontWeight: '900', fontSize: 16, color: '#111' },
  iconBtn: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  dateBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e5e7eb' },
  dateTxt: { fontWeight: '800', color: '#111' },

  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipTxt: { fontWeight: '900', color: '#111' },
  chipTxtActive: { color: '#fff' },

  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#eee' },
  hora: { width: 56, fontWeight: '900', color: '#111' },
  badge: { flex: 1, textAlign: 'center', fontWeight: '800', borderRadius: 999, paddingVertical: 6 },
  btnSmall: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0a7', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '800' },
});
