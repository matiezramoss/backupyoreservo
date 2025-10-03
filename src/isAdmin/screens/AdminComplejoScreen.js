// src/isAdmin/screens/AdminComplejoScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { findMyAdminComplejoId, subscribeComplejoById } from '../../services/adminScope';

export default function AdminComplejoScreen() {
  const route = useRoute();
  const [complexId, setComplexId] = useState(route?.params?.complexId || null);
  const [cx, setCx] = useState(null);

  useEffect(() => {
    (async () => {
      const id = complexId || await findMyAdminComplejoId();
      if (!id) return Alert.alert('Admin', 'Tu usuario no está asignado a ningún complejo (users.adminOf).');
      setComplexId(id);
      const unsub = subscribeComplejoById(id, setCx, (e) => Alert.alert('Error', String(e?.message || e)));
      return () => unsub && unsub();
    })();
  }, []);

  if (!cx) {
    return <View style={s.center}><ActivityIndicator /></View>;
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 24 }}>
      <View style={s.card}>
        <Text style={s.title}>{cx.name || '(sin nombre)'}</Text>
        <Text style={s.label}>Dirección</Text>
        <Text style={s.text}>{cx.address || '—'}</Text>
        <Text style={s.label}>Teléfono</Text>
        <Text style={s.text}>{cx.phone || '—'}</Text>
        <Text style={s.label}>Tipos</Text>
        <Text style={s.text}>{Array.isArray(cx.tipos) ? cx.tipos.join(', ') : '—'}</Text>
        <Text style={s.label}>Canchas</Text>
        <Text style={s.text}>{cx.canchas ? JSON.stringify(cx.canchas) : '—'}</Text>
        <Text style={s.label}>Horarios base</Text>
        <Text style={s.text}>{cx.horariosBase ? JSON.stringify(cx.horariosBase) : '—'}</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#eee', gap: 6 },
  title: { fontSize: 18, fontWeight: '900', color: '#111', marginBottom: 6 },
  label: { marginTop: 8, fontWeight: '800', color: '#111' },
  text: { color: '#444' },
});
