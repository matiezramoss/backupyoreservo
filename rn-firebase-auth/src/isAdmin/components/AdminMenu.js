// src/isAdmin/components/AdminMenu.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, TouchableWithoutFeedback, StyleSheet, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { findMyAdminComplejoId } from '../../services/adminScope';
import { signOut } from 'firebase/auth';
import { auth } from '../../services/firebase';

export default function AdminMenu() {
  const navigation = useNavigation();
  const [open, setOpen] = useState(false);

  const go = async (screen) => {
    setOpen(false);
    const complexId = await findMyAdminComplejoId();
    navigation.navigate(screen, { complexId });
  };

  const onLogout = async () => {
    try {
      setOpen(false);
      await signOut(auth);
      // Volvemos a la pila principal (tu flujo ya maneja el estado auth)
      Alert.alert('Sesión cerrada', 'Cerraste sesión correctamente.');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <>
      <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="menu-outline" size={22} color="#111" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={s.backdrop} />
        </TouchableWithoutFeedback>

        <View style={s.panel}>
          <Text style={s.title}>Acciones</Text>

          <Item icon="calendar-outline" label="Reservas" onPress={() => go('AdminReservas')} />
          <Item icon="business-outline" label="Mi complejo" onPress={() => go('AdminComplejo')} />

          <View style={s.divider} />

          <Item icon="log-out-outline" label="Salir" onPress={onLogout} />
          <View style={{ height: 6 }} />
        </View>
      </Modal>
    </>
  );
}

function Item({ icon, label, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={s.item} activeOpacity={0.8}>
      <Ionicons name={icon} size={20} color="#111" />
      <Text style={s.itemText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#999" />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  panel: {
    position: 'absolute', top: 56, right: 10, width: 250, backgroundColor: '#fff',
    borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#eee'
  },
  title: { fontWeight: '900', fontSize: 16, marginBottom: 8, color: '#111' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  itemText: { flex: 1, fontWeight: '700', color: '#111' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8, borderRadius: 1 },
});
