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
  Alert,
  ActivityIndicator,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthProvider';
import { signOut } from '../../services/auth';
import { pagarPrueba } from '../../services/mpService';

export default function HamburgerMenu() {
  const navigation = useNavigation();
  const { user, profile } = useAuth?.() || {};
  const [open, setOpen] = useState(false);
  const [paying, setPaying] = useState(false);

  const displayName = useMemo(
    () => profile?.displayName || user?.displayName || 'Usuario',
    [profile, user]
  );
  const email = user?.email || profile?.email || '—';
  const isOwner = profile?.isOwner === true;

  const go = (screen, params = {}) => {
    setOpen(false);
    navigation.navigate(screen, params);
  };

  const onPressBuscar = () => {
    go('UserTabs', { screen: 'Complejos', params: { openSearch: true } });
  };

  const onPressTorneos = () => {
    go('Torneos');
  };

  const onPressMisReservas = () => {
    go('MyBookings');
  };

  const onPressOwnerStudio = () => {
    setOpen(false);
    const candidateNames = ['OwnerPanel', 'OwnerPanelScreen', 'OwnerStudio', 'OwnerStudioScreen'];
    let nav = navigation;
    for (let i = 0; i < 4 && nav; i += 1) {
      const state = nav.getState?.();
      const routeNames = state?.routeNames || [];
      const found = candidateNames.find((n) => routeNames.includes(n));
      if (found) {
        nav.navigate(found);
        return;
      }
      nav = nav.getParent?.();
    }
    console.warn(
      '[HamburgerMenu] No se encontró ninguna screen de Owner (OwnerPanel/OwnerStudio) en los navegadores montados.'
    );
  };

  const onPressLogout = async () => {
    setOpen(false);
    await signOut();
  };

  // 👇 Acción directa: crear preferencia y abrir checkout (sandbox o prod según flag env)
  const onPressPagoPrueba = async () => {
    try {
      setPaying(true);
      await pagarPrueba();
      setOpen(false);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="menu-outline" size={22} color="#111" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View style={styles.panel}>
          <View style={styles.userBox}>
            <Ionicons name="person-circle-outline" size={40} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.userMail} numberOfLines={1}>{email}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <MenuItem icon="search-outline" label="Buscar" onPress={onPressBuscar} />
          <MenuItem icon="trophy-outline" label="Torneos" onPress={onPressTorneos} />
          <MenuItem icon="calendar-outline" label="Mis reservas" onPress={onPressMisReservas} />

          {/* Pago de prueba directo */}
          <TouchableOpacity
            onPress={onPressPagoPrueba}
            style={styles.item}
            activeOpacity={0.8}
            disabled={paying}
          >
            <Ionicons name="card-outline" size={20} color="#111" />
            <Text style={styles.itemText}>
              {paying ? 'Generando pago…' : 'Pago de prueba (MP)'}
            </Text>
            {paying ? (
              <ActivityIndicator size="small" />
            ) : (
              <Ionicons name="chevron-forward" size={18} color="#999" />
            )}
          </TouchableOpacity>

          {isOwner && (
            <>
              <View style={styles.divider} />
              <MenuItem icon="construct-outline" label="Owner Studio" onPress={onPressOwnerStudio} />
            </>
          )}

          <View style={[styles.divider, { marginTop: 12 }]} />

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
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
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
