// // src/isUser/components/HamburgerMenu.js
// import Ionicons from '@expo/vector-icons/Ionicons';
// import { useNavigation } from '@react-navigation/native';
// import { useMemo, useState } from 'react';
// import {
//   Alert,
//   Linking,
//   Modal,
//   Platform,
//   Share,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   TouchableWithoutFeedback,
//   View,
// } from 'react-native';
// import { useAuth } from '../../context/AuthProvider';
// import { signOut } from '../../services/auth';
// // import { pagarPrueba } from '../../services/mpService'; // lo dejamos fuera por ahora

// export default function HamburgerMenu() {
//   const navigation = useNavigation();
//   const { user, profile } = useAuth?.() || {};
//   const [open, setOpen] = useState(false);

//   const displayName = useMemo(
//     () => profile?.displayName || user?.displayName || 'Usuario',
//     [profile, user]
//   );
//   const email = user?.email || profile?.email || '—';
//   const isOwner = profile?.isOwner === true;

//   const go = (screen, params = {}) => {
//     setOpen(false);
//     navigation.navigate(screen, params);
//   };

//   const onPressBuscar = () => {
//     go('UserTabs', { screen: 'Complejos', params: { openSearch: true } });
//   };
//   const onPressTorneos = () => go('Torneos');
//   const onPressMisReservas = () => go('MyBookings');
//   const onPressPadel = () => go('Padel');             
//   const onPressContact = () => go('Contact');         

//   const onPressRecomendar = async () => {           
//     try {
//       await Share.share({
//         message:
//           'Probá YoReservo ⚽️ Reservá canchas fácil y rápido.\n\nAndroid (preview): https://expo.dev/accounts/matiasezramos/projects/rn-firebase-auth',
//         title: 'Recomendá YoReservo',
//       });
//     } catch (e) {
//       Alert.alert('Ups', 'No se pudo abrir el menú de compartir.');
//     } finally {
//       setOpen(false);
//     }
//   };

//   const onPressLogout = async () => {
//     setOpen(false);
//     await signOut();
//   };

//   // 👉 NUEVO: mailto
//   const openEmail = () => {
//     const subject = encodeURIComponent('Quiero sumar mi complejo');
//     const body = encodeURIComponent('Hola, me gustaría sumar mi complejo a YoReservo. ¡Gracias!');
//     Linking.openURL(`mailto:somosqruta@gmail.com?subject=${subject}&body=${body}`);
//   };

//   // Alturas seguras para no chocar con status bar ni barra de navegación
//   const topInset = Platform.select({
//     ios: 60,
//     android: (StatusBar.currentHeight || 0) + 12,
//     default: 56,
//   });
//   const bottomInset = Platform.OS === 'android' ? 28 : 14;

//   return (
//     <>
//       <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
//         <Ionicons name="menu-outline" size={22} color="#111" />
//       </TouchableOpacity>

//       <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
//         {/* Fondo con blur/fade */}
//         <TouchableWithoutFeedback onPress={() => setOpen(false)}>
//           <View style={styles.backdrop} />
//         </TouchableWithoutFeedback>

//         {/* Panel “glass” flotante — ahora height fit-content */}
//         <View style={[styles.panel, { top: topInset, paddingBottom: bottomInset }]}>
//           <View style={styles.headerRow}>
//             <View style={styles.avatar}>
//               <Ionicons name="person" size={22} color="#0a7" />
//             </View>
//             <View style={{ flex: 1, marginLeft: 8 }}>
//               <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
//               <Text style={styles.userMail} numberOfLines={1}>{email}</Text>
//             </View>
//             <TouchableOpacity onPress={() => setOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
//               <Ionicons name="close" size={18} color="#666" />
//             </TouchableOpacity>
//           </View>

//           <View style={styles.section}>
//             <MenuItem icon="search-outline" label="Buscar complejos" onPress={onPressBuscar} />
//             <MenuItem icon="trophy-outline" label="Torneos" onPress={onPressTorneos} />
//             <MenuItem icon="calendar-outline" label="Mis reservas" onPress={onPressMisReservas} />
//             <MenuItem icon="tennisball-outline" label="Pádel" onPress={onPressPadel} />
//           </View>

//           <View style={styles.section}>
//             <MenuItem icon="chatbubble-ellipses-outline" label="Contactanos" onPress={onPressContact} />
//             <MenuItem icon="share-social-outline" label="Recomendar app" onPress={onPressRecomendar} />
//           </View>

//           {isOwner && (
//             <View style={styles.section}>
//               <MenuItem icon="construct-outline" label="Owner Studio" onPress={() => go('OwnerStudio')} />
//             </View>
//           )}

//           {/* 👉 NUEVO: caja de “¿Querés sumar tu complejo?” con mailto */}
//           <View style={styles.contactBox}>
//             <Text style={styles.contactTitle}>¿Querés sumar tu complejo?</Text>
//             <TouchableOpacity style={styles.contactRow} onPress={openEmail} activeOpacity={0.8}>
//               <Ionicons name="mail-outline" size={18} color="#0a7" />
//               <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.footer}>
//             <MenuItem icon="exit-outline" label="Salir" onPress={onPressLogout} danger />
//           </View>
//         </View>
//       </Modal>
//     </>
//   );
// }

// function MenuItem({ icon, label, onPress, danger }) {
//   return (
//     <TouchableOpacity onPress={onPress} style={[styles.item, danger && { backgroundColor: '#fff5f5' }]} activeOpacity={0.9}>
//       <View style={[styles.iconWrap, danger && { borderColor: '#fca5a5', backgroundColor: '#fee2e2' }]}>
//         <Ionicons name={icon} size={18} color={danger ? '#b91c1c' : '#0a7'} />
//       </View>
//       <Text style={[styles.itemText, danger && { color: '#b91c1c', fontWeight: '800' }]} numberOfLines={1}>
//         {label}
//       </Text>
//       <Ionicons name="chevron-forward" size={18} color={danger ? '#b91c1c' : '#9ca3af'} />
//     </TouchableOpacity>
//   );
// }

// const styles = StyleSheet.create({
//   backdrop: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(16,16,16,0.25)',
//   },
//   panel: {
//     position: 'absolute',
//     right: 10,
//     left: 10,
//     backgroundColor: 'rgba(255,255,255,0.88)',
//     borderRadius: 18,
//     padding: 14,
//     borderWidth: 1,
//     borderColor: 'rgba(234,234,234,0.9)',
//     // “glass” shadow
//     shadowColor: '#000',
//     shadowOpacity: 0.08,
//     shadowRadius: 16,
//     shadowOffset: { width: 0, height: 8 },
//     elevation: 8,
//     // 👇 fit-content con seguridad
//     maxHeight: '85%',
//   },
//   headerRow: {
//     flexDirection: 'row', alignItems: 'center', marginBottom: 10,
//   },
//   avatar: {
//     width: 36, height: 36, borderRadius: 18,
//     borderWidth: 1, borderColor: '#0a7',
//     alignItems: 'center', justifyContent: 'center',
//     backgroundColor: '#F5FFFB',
//   },
//   userName: { fontSize: 16, fontWeight: '900', color: '#111' },
//   userMail: { fontSize: 12, color: '#666', marginTop: 2 },

//   section: {
//     backgroundColor: '#fff',
//     borderRadius: 14,
//     borderWidth: 1,
//     borderColor: '#eef2f2',
//     padding: 8,
//     marginTop: 10,
//   },
//   item: {
//     flexDirection: 'row', alignItems: 'center',
//     paddingVertical: 10, paddingHorizontal: 8,
//     borderRadius: 12,
//   },
//   iconWrap: {
//     width: 34, height: 34, borderRadius: 10,
//     borderWidth: 1, borderColor: '#c7f0e3',
//     alignItems: 'center', justifyContent: 'center',
//     backgroundColor: '#e8fbf4',
//     marginRight: 10,
//   },
//   itemText: { flex: 1, fontSize: 15, color: '#111', fontWeight: '700' },

//   footer: {
//     marginTop: 12,
//     backgroundColor: '#fff',
//     borderRadius: 14,
//     borderWidth: 1,
//     borderColor: '#fee2e2',
//     padding: 8,
//   },

//   // 👉 NUEVOS estilos del bloque de contacto
//   contactBox: {
//     marginTop: 12,
//     backgroundColor: '#fff',
//     borderRadius: 14,
//     borderWidth: 1,
//     borderColor: '#eef2f2',
//     padding: 10,
//   },
//   contactTitle: {
//     fontSize: 14,
//     fontWeight: '800',
//     color: '#111',
//     marginBottom: 6,
//   },
//   contactRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 0,
//   },
//   contactMail: {
//     marginLeft: 8,
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#0a7',
//   },
// });


// src/isUser/components/HamburgerMenu.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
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
// import { pagarPrueba } from '../../services/mpService'; // lo dejamos fuera por ahora

export default function HamburgerMenu() {
  const navigation = useNavigation();
  const { user, profile } = useAuth?.() || {};
  const [open, setOpen] = useState(false);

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
  const onPressPadel = () => go('Padel');
  const onPressContact = () => go('Contactanos'); // ✅ FIX: antes decía 'Contact'

  const onPressRecomendar = async () => {
    try {
      await Share.share({
        message:
          'Probá YoReservo ⚽️ Reservá canchas fácil y rápido.\n\nAndroid (preview): https://expo.dev/accounts/matiasezramos/projects/rn-firebase-auth',
        title: 'Recomendá YoReservo',
      });
    } catch (e) {
      Alert.alert('Ups', 'No se pudo abrir el menú de compartir.');
    } finally {
      setOpen(false);
    }
  };

  const onPressLogout = async () => {
    setOpen(false);
    await signOut();
  };

  // 👉 NUEVO: mailto
  const openEmail = () => {
    const subject = encodeURIComponent('Quiero sumar mi complejo');
    const body = encodeURIComponent('Hola, me gustaría sumar mi complejo a YoReservo. ¡Gracias!');
    Linking.openURL(`mailto:somosqruta@gmail.com?subject=${subject}&body=${body}`);
  };

  // Alturas seguras para no chocar con status bar ni barra de navegación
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
        {/* Fondo con blur/fade */}
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        {/* Panel “glass” flotante — ahora height fit-content */}
        <View style={[styles.panel, { top: topInset, paddingBottom: bottomInset }]}>
          <View style={styles.headerRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={22} color="#0a7" />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.userMail} numberOfLines={1}>{email}</Text>
            </View>
            <TouchableOpacity onPress={() => setOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={18} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <MenuItem icon="search-outline" label="Buscar complejos" onPress={onPressBuscar} />
            <MenuItem icon="trophy-outline" label="Torneos" onPress={onPressTorneos} />
            <MenuItem icon="calendar-outline" label="Mis reservas" onPress={onPressMisReservas} />
            <MenuItem icon="tennisball-outline" label="Pádel" onPress={onPressPadel} />
          </View>

          <View style={styles.section}>
            <MenuItem icon="chatbubble-ellipses-outline" label="Contactanos" onPress={onPressContact} />
            <MenuItem icon="share-social-outline" label="Recomendar app" onPress={onPressRecomendar} />
          </View>

          {isOwner && (
            <View style={styles.section}>
              <MenuItem icon="construct-outline" label="Owner Studio" onPress={() => go('OwnerStudio')} />
            </View>
          )}

          {/* 👉 NUEVO: caja de “¿Querés sumar tu complejo?” con mailto */}
          <View style={styles.contactBox}>
            <Text style={styles.contactTitle}>¿Querés sumar tu complejo?</Text>
            <TouchableOpacity style={styles.contactRow} onPress={openEmail} activeOpacity={0.8}>
              <Ionicons name="mail-outline" size={18} color="#0a7" />
              <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <MenuItem icon="exit-outline" label="Salir" onPress={onPressLogout} danger />
          </View>
        </View>
      </Modal>
    </>
  );
}

function MenuItem({ icon, label, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.item, danger && { backgroundColor: '#fff5f5' }]} activeOpacity={0.9}>
      <View style={[styles.iconWrap, danger && { borderColor: '#fca5a5', backgroundColor: '#fee2e2' }]}>
        <Ionicons name={icon} size={18} color={danger ? '#b91c1c' : '#0a7'} />
      </View>
      <Text style={[styles.itemText, danger && { color: '#b91c1c', fontWeight: '800' }]} numberOfLines={1}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={danger ? '#b91c1c' : '#9ca3af'} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,16,16,0.25)',
  },
  panel: {
    position: 'absolute',
    right: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(234,234,234,0.9)',
    // “glass” shadow
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    // 👇 fit-content con seguridad
    maxHeight: '85%',
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 10,
  },
  avatar: {
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 1, borderColor: '#0a7',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F5FFFB',
  },
  userName: { fontSize: 16, fontWeight: '900', color: '#111' },
  userMail: { fontSize: 12, color: '#666', marginTop: 2 },

  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#eef2f2',
    padding: 8,
    marginTop: 10,
  },
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, paddingHorizontal: 8,
    borderRadius: 12,
  },
  iconWrap: {
    width: 34, height: 34, borderRadius: 10,
    borderWidth: 1, borderColor: '#c7f0e3',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#e8fbf4',
    marginRight: 10,
  },
  itemText: { flex: 1, fontSize: 15, color: '#111', fontWeight: '700' },

  footer: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#fee2e2',
    padding: 8,
  },

  // 👉 NUEVOS estilos del bloque de contacto
  contactBox: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#eef2f2',
    padding: 10,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111',
    marginBottom: 6,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  contactMail: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '700',
    color: '#0a7',
  },
});
