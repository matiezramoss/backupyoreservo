// src/isAdmin/screens/AdminReservasListaScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../../context/AuthProvider';
import {
  dformat, findMyAdminComplexId, subscribeReservasByDate,
  updateReservaAdmin, deleteReservaAdmin
} from '../../services/adminScope';

export default function AdminReservasListaScreen() {
  const { user } = useAuth?.() || {};
  const [complexId, setComplexId] = useState(null);
  const [date, setDate] = useState(new Date());
  const dateStr = useMemo(() => dformat.fmtDate(date), [date]);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    (async () => {
      const id = await findMyAdminComplexId(user?.uid);
      if (!id) return Alert.alert('Admin', 'Tu usuario no está asignado a ningún complejo.');
      setComplexId(id);
    })();
  }, [user?.uid]);

  useEffect(() => {
    if (!complexId) return;
    const unsub = subscribeReservasByDate(complexId, dateStr, setRows, (e) => Alert.alert('Error', String(e?.message || e)));
    return unsub;
  }, [complexId, dateStr]);

  async function onDelete(id) {
    try {
      await deleteReservaAdmin(complexId, id);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  }

  // edición simple: cambiar hora/tipo con inputs inline
  async function onSave(item) {
    try {
      await updateReservaAdmin(complexId, item.id, { hora: item.hora, tipo: Number(item.tipo) });
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.header}>
        <Text style={s.title}>Reservas del {dateStr}</Text>
      </View>
      <FlatList
        contentContainerStyle={{ padding: 14, gap: 10 }}
        data={rows}
        keyExtractor={(it) => it.id}
        renderItem={({ item, index }) => (
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.primary}>{item.hora} • Tipo {item.tipo}</Text>
              <Text style={s.muted}>{item.customerName || '—'} {item.customerPhone ? `• ${item.customerPhone}` : ''}</Text>
            </View>
            <TextInput
              style={[s.kbd, { minWidth: 64 }]}
              value={String(item.hora)}
              onChangeText={(v) => setRows(arr => arr.map((r, i) => i === index ? { ...r, hora: v } : r))}
            />
            <TextInput
              style={[s.kbd, { minWidth: 40 }]}
              value={String(item.tipo)}
              keyboardType="number-pad"
              onChangeText={(v) => setRows(arr => arr.map((r, i) => i === index ? { ...r, tipo: v } : r))}
            />
            <TouchableOpacity style={[s.btn, { backgroundColor: '#0a7' }]} onPress={() => onSave(rows[index])}>
              <Ionicons name="save-outline" size={16} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, { backgroundColor: '#b91c1c' }]} onPress={() => onDelete(item.id)}>
              <Ionicons name="trash-outline" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 0 }} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  title: { fontSize: 18, fontWeight: '900', color: '#111' },
  row: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { fontWeight: '900', color: '#111' },
  muted: { color: '#6b7280' },
  kbd: { paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, backgroundColor: '#f7f7f7', fontWeight: '800' },
  btn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, marginLeft: 4 },
});
