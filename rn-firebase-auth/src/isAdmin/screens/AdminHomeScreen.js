// src/isAdmin/screens/AdminHomeScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { findMyAdminComplejoId, subscribeReservasByDate } from '../../services/adminScope';
import AdminMenu from '../components/AdminMenu';

const fmtDate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
};

export default function AdminHomeScreen() {
  const navigation = useNavigation();
  const [complexId, setComplexId] = useState(null);
  const [hoy, setHoy] = useState(0);

  useEffect(() => {
    navigation.setOptions({ headerRight: () => <AdminMenu /> });
  }, [navigation]);

  useEffect(() => {
    (async () => {
      const id = await findMyAdminComplejoId();
      if (!id) {
        Alert.alert('Admin', 'Tu usuario no está asignado a ningún complejo (users.adminOf).');
        return;
      }
      setComplexId(id);

      const unsub = subscribeReservasByDate(id, fmtDate(new Date()), (rows) => {
        setHoy(rows.length || 0);
      });
      return () => unsub && unsub();
    })();
  }, []);

  const open = (screen) => navigation.navigate(screen, { complexId });

  return (
    <View style={s.container}>
      <Text style={s.h1}>Hola {''}</Text>

      <View style={s.card}>
        <Text style={s.cardTitle}>Tu complejo</Text>
        <TouchableOpacity style={s.btnDark} onPress={() => open('AdminComplejo')}>
          <Ionicons name="business-outline" size={16} color="#fff" />
          <Text style={s.btnDarkText}>Ver información</Text>
        </TouchableOpacity>
      </View>

      <View style={s.card}>
        <Text style={s.cardTitle}>Reservas de hoy</Text>
        <Text style={s.bigNumber}>{hoy}</Text>
        <TouchableOpacity style={s.btnPrimary} onPress={() => open('AdminReservas')}>
          <Ionicons name="calendar-outline" size={16} color="#fff" />
          <Text style={s.btnPrimaryText}>Abrir reservas</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 14, gap: 12 },
  h1: { fontSize: 22, fontWeight: '900', marginBottom: 4, color: '#111' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#eee', gap: 10 },
  cardTitle: { fontWeight: '900', color: '#111' },
  bigNumber: { fontSize: 28, fontWeight: '900', color: '#111' },
  btnPrimary: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#0a7', padding: 12, borderRadius: 10, justifyContent: 'center' },
  btnPrimaryText: { color: '#fff', fontWeight: '800' },
  btnDark: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#111', padding: 12, borderRadius: 10, justifyContent: 'center' },
  btnDarkText: { color: '#fff', fontWeight: '800' },
});
