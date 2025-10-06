// src/isUser/components/HamburgerMenu.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { signOut } from '../../services/auth';
import { pagarPrueba } from '../../services/mpService';

const ACCENT = '#0a7';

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

  const onPressTorneos = () => go('Torneos');
  const onPressMisReservas = () => go('MyBookings');
  const onPressPadel = () => go('Padel');               // nueva
  const onPressContactanos = () => go('Contactanos');   // nueva
  const onPressRecomendar = async () => {               // nueva
    try {
      const link = 'https://expo.dev/%40matiasezramos/rn-firebase-auth'; // poné acá tu link público si querés
      await Share.share({
        message: `Probá Yo Reservo ⚽️\n\nDescargá la app: ${link}`,
      });
    } catch (e) {
      Alert.alert('Compartir', String(e?.message || e));
    } finally {
      setOpen(false);
    }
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
    console.warn('[HamburgerMenu] No se encontró ninguna screen de Owner (OwnerPanel/OwnerStudio).');
  };

  const onPressLogout = async () => {
    setOpen(false);
    await signOut();
  };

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

  // insets para no chocar con status/navigation bars
  const topInset = Platform.select({
    ios: 60,
    android: (StatusBar.currentHeight || 0) + 12,
    default: 56,
  });
  const bottomInset = Platform.OS === 'android' ? 28 : 14;

  return (
    <>
      <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="menu-outline" size={22} color="#111" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View style={[styles.panel, { top: topInset, bottom: bottomInset }]}>
          {/* Header usuario */}
          <View style={styles.userHeader}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={22} color="#0a7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.userMail} numberOfLines={1}>{email}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          {/* Sección navegación principal */}
          <SectionTitle icon="grid-outline" title="General" />
          <MenuItem icon="search-outline" label="Buscar complejos" onPress={onPressBuscar} />
          <MenuItem icon="calendar-outline" label="Mis reservas" onPress={onPressMisReservas} />
          <MenuItem icon="trophy-outline" label="Torneos" onPress={onPressTorneos} />

          <View style={styles.separator} />

          {/* Novedades y crecimiento */}
          <SectionTitle icon="sparkles-outline" title="Explorar" />
          <MenuItem icon="tennisball-outline" label="Pádel" onPress={onPressPadel} />
          <MenuItem icon="share-outline" label="Recomendar" onPress={onPressRecomendar} />
          <MenuItem icon="chatbubble-ellipses-outline" label="Contactanos" onPress={onPressContactanos} />

          {/* Pago prueba (si lo usás, descomentalo) */}
          {/* <MenuItem icon="card-outline" label="Pago de prueba" onPress={onPressPagoPrueba} /> */}

          {isOwner && (
            <>
              <View style={styles.separator} />
              <SectionTitle icon="construct-outline" title="Owner" />
              <MenuItem icon="build-outline" label="Owner Studio" onPress={onPressOwnerStudio} />
            </>
          )}

          <View style={{ flex: 1 }} />

          <View style={styles.separator} />
          <MenuItem icon="exit-outline" label="Salir" onPress={onPressLogout} danger />
        </View>
      </Modal>
    </>
  );
}

function SectionTitle({ icon, title }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon} size={14} color="#999" />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function MenuItem({ icon, label, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.item} activeOpacity={0.85}>
      <View style={[styles.itemIconWrap, danger && { backgroundColor: '#fee' }]}>
        <Ionicons name={icon} size={18} color={danger ? '#b91c1c' : ACCENT} />
      </View>
      <Text style={[styles.itemText, danger && { color: '#b91c1c', fontWeight: '800' }]} numberOfLines={1}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={danger ? '#b91c1c' : '#aaa'} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  panel: {
    position: 'absolute',
    right: 10,
    width: 280,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eef2f3',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 10,
  },
  avatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#EAF7F1',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#D6F0E3',
  },
  userName: { fontSize: 16, fontWeight: '900', color: '#111' },
  userMail: { fontSize: 12, color: '#666', marginTop: 2 },
  separator: { height: 1, backgroundColor: '#f2f2f2', marginVertical: 10 },

  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, paddingHorizontal: 2 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: '#999' },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  itemIconWrap: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: '#F1FBF6',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E3F5EB',
  },
  itemText: { flex: 1, fontSize: 15, color: '#111', fontWeight: '700' },
});
