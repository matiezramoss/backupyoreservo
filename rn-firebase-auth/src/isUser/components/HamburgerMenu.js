// src/isUser/components/HamburgerMenu.js
import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Platform,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthProvider';
import { signOut } from '../../services/auth';

export default function HamburgerMenu() {
  const navigation = useNavigation();
  const { user, profile } = useAuth(); // 👈 uso directo
  const [open, setOpen] = useState(false);

  const displayName = useMemo(
    () => profile?.displayName || user?.displayName || 'Usuario',
    [profile, user]
  );
  const email = user?.email || profile?.email || '—';
  const isOwner = !!profile?.isOwner; // 👈 clave para mostrar el item

  const onPressBuscar = () => {
    setOpen(false);
<<<<<<< HEAD
=======
    // Abre el buscador de COMPLEJOS (como lo tenías)
>>>>>>> ec0380a (creo que isowner implementado ok)
    navigation.navigate('UserTabs', { screen: 'Complejos', params: { openSearch: true } });
  };

  const onPressTorneos = () => {
    setOpen(false);
    navigation.navigate('Torneos');
  };

<<<<<<< HEAD
  const onPressOwnerPanel = () => {
    setOpen(false);
=======
  const onPressOwner = () => {
    setOpen(false);
    // Necesita tener registrada la screen "OwnerPanel" en tu stack
>>>>>>> ec0380a (creo que isowner implementado ok)
    navigation.navigate('OwnerPanel');
  };

  const onPressLogout = async () => {
    setOpen(false);
    await signOut();
  };

  return (
    <>
      {/* Botón hamburguesa en el header */}
      <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="menu-outline" size={22} color="#111" />
      </TouchableOpacity>

      {/* Menú modal (panel lateral simple) */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View style={styles.panel}>
          {/* Header usuario */}
          <View style={styles.userBox}>
            <Ionicons name="person-circle-outline" size={40} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.userMail} numberOfLines={1}>
                {email}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Acciones */}
          <MenuItem icon="search-outline" label="Buscar" onPress={onPressBuscar} />
          <MenuItem icon="trophy-outline" label="Torneos" onPress={onPressTorneos} />

<<<<<<< HEAD
          {/* Solo para owner */}
          {profile?.isOwner === true && (
            <MenuItem icon="construct-outline" label="Owner Panel" onPress={onPressOwnerPanel} />
          )}
=======
          {/* 👇 Solo visible para dueños (isOwner: true) */}
          {isOwner && <MenuItem icon="key-outline" label="Owner Panel" onPress={onPressOwner} />}
>>>>>>> ec0380a (creo que isowner implementado ok)

          <View style={[styles.divider, { marginTop: 12 }]} />

          {/* Salir abajo */}
          <View style={{ flex: 1 }} />
          <MenuItem icon="exit-outline" label="Salir" onPress={onPressLogout} danger />
        </View>
      </Modal>
    </>
  );
}

function MenuItem({ icon, label, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.item} activeOpacity={0.8}>
      <Ionicons name={icon} size={20} color={danger ? '#b91c1c' : '#111'} />
      <Text style={[styles.itemText, danger && { color: '#b91c1c', fontWeight: '700' }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={danger ? '#b91c1c' : '#999'} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  panel: {
    position: 'absolute',
    top: Platform.select({ ios: 60, android: 56 }),
    right: 10,
    bottom: 14,
    width: 260,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },
  userBox: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  userName: { fontSize: 16, fontWeight: '800', color: '#111' },
  userMail: { fontSize: 12, color: '#666', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  itemText: { flex: 1, fontSize: 15, color: '#111', fontWeight: '600' },
});
