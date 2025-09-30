// // src/isAdmin/components/AdminMenu.js
// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   Modal,
//   TouchableWithoutFeedback,
//   StyleSheet,
//   Alert,
// } from 'react-native';
// import Ionicons from '@expo/vector-icons/Ionicons';
// import { useNavigation } from '@react-navigation/native';
// import { findMyAdminComplejoId } from '../../services/adminScope';
// import { signOut } from 'firebase/auth';
// import { auth } from '../../services/firebase';

// export default function AdminMenu() {
//   const navigation = useNavigation();
//   const [open, setOpen] = useState(false);

//   const ensureComplexId = async () => {
//     const complexId = await findMyAdminComplejoId();
//     if (!complexId) {
//       Alert.alert('Sin complejo', 'Este usuario no administra ningún complejo.');
//       return null;
//     }
//     return complexId;
//   };

//   const goReservasHoy = async () => {
//     setOpen(false);
//     const complexId = await ensureComplexId();
//     if (!complexId) return;
//     navigation.navigate('AdminReservasLista', { scope: 'today', complexId });
//   };

//   const goReservasSiguientes = async () => {
//     setOpen(false);
//     const complexId = await ensureComplexId();
//     if (!complexId) return;
//     navigation.navigate('AdminReservasLista', { scope: 'future', complexId });
//   };

//   const goCrearReserva = async () => {
//     setOpen(false);
//     const complexId = await ensureComplexId();
//     if (!complexId) return;
//     navigation.navigate('AdminReservas', { complexId });
//   };

//   const goComplejo = async () => {
//     setOpen(false);
//     const complexId = await ensureComplexId();
//     if (!complexId) return;
//     navigation.navigate('AdminComplejo', { complexId });
//   };

//   const onLogout = async () => {
//     try {
//       setOpen(false);
//       await signOut(auth);
//       Alert.alert('Sesión cerrada', 'Cerraste sesión correctamente.');
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   return (
//     <>
//       <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
//         <Ionicons name="menu-outline" size={22} color="#111" />
//       </TouchableOpacity>

//       <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
//         <TouchableWithoutFeedback onPress={() => setOpen(false)}>
//           <View style={s.backdrop} />
//         </TouchableWithoutFeedback>

//         <View style={s.panel}>
//           <Text style={s.title}>Acciones</Text>

//           {/* NUEVOS accesos directos bien diferenciados */}
//           <Item icon="today-outline" label="Reservas de hoy" onPress={goReservasHoy} />
//           <Item icon="calendar-outline" label="Próximas reservas" onPress={goReservasSiguientes} />

//           <View style={s.divider} />

//           <Item icon="add-circle-outline" label="Crear reserva" onPress={goCrearReserva} />
//           <Item icon="business-outline" label="Mi complejo" onPress={goComplejo} />

//           <View style={s.divider} />

//           <Item icon="log-out-outline" label="Salir" onPress={onLogout} />
//           <View style={{ height: 6 }} />
//         </View>
//       </Modal>
//     </>
//   );
// }

// function Item({ icon, label, onPress }) {
//   return (
//     <TouchableOpacity onPress={onPress} style={s.item} activeOpacity={0.8}>
//       <Ionicons name={icon} size={20} color="#111" />
//       <Text style={s.itemText}>{label}</Text>
//       <Ionicons name="chevron-forward" size={18} color="#999" />
//     </TouchableOpacity>
//   );
// }

// const s = StyleSheet.create({
//   backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
//   panel: {
//     position: 'absolute',
//     top: 56,
//     right: 10,
//     width: 250,
//     backgroundColor: '#fff',
//     borderRadius: 14,
//     padding: 14,
//     borderWidth: 1,
//     borderColor: '#eee',
//   },
//   title: { fontWeight: '900', fontSize: 16, marginBottom: 8, color: '#111' },
//   item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
//   itemText: { flex: 1, fontWeight: '700', color: '#111' },
//   divider: { height: 1, backgroundColor: '#eee', marginVertical: 8, borderRadius: 1 },
// });

// src/isAdmin/components/AdminMenu.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Alert,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { findMyAdminComplejoId } from '../../services/adminScope';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../services/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function AdminMenu() {
  const navigation = useNavigation();
  const [open, setOpen] = useState(false);
  const [complexId, setComplexId] = useState(null);
  const [complexName, setComplexName] = useState('');
  const email = auth.currentUser?.email || '';

  // Resolver complejo y nombre para mostrar en el encabezado del menú
  useEffect(() => {
    let alive = true;
    (async () => {
      const id = await findMyAdminComplejoId();
      if (!alive) return;
      setComplexId(id || null);
      if (id) {
        const snap = await getDoc(doc(db, 'complejos', id));
        if (alive) setComplexName(snap.exists() ? (snap.data().name || '') : '');
      }
    })();
    return () => { alive = false; };
  }, []);

  const ensureComplexId = async () => {
    if (complexId) return complexId;
    const id = await findMyAdminComplejoId();
    if (!id) {
      Alert.alert('Sin complejo', 'Este usuario no administra ningún complejo.');
      return null;
    }
    setComplexId(id);
    return id;
  };

  const goHoy = async () => {
    setOpen(false);
    const id = await ensureComplexId(); if (!id) return;
    navigation.navigate('AdminReservasLista', { scope: 'today', complexId: id });
  };

  const goProximas = async () => {
    setOpen(false);
    const id = await ensureComplexId(); if (!id) return;
    navigation.navigate('AdminReservasLista', { scope: 'future', complexId: id });
  };

  const goCrear = async () => {
    setOpen(false);
    const id = await ensureComplexId(); if (!id) return;
    navigation.navigate('AdminReservas', { complexId: id });
  };

  const goComplejo = async () => {
    setOpen(false);
    const id = await ensureComplexId(); if (!id) return;
    navigation.navigate('AdminComplejo', { complexId: id });
  };

  const onLogout = async () => {
    try {
      setOpen(false);
      await signOut(auth);
      Alert.alert('Sesión cerrada', 'Cerraste sesión correctamente.');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <>
      {/* Botón del header */}
      <TouchableOpacity onPress={() => setOpen(true)} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="menu-outline" size={22} color="#111" />
      </TouchableOpacity>

      {/* Modal */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={s.backdrop} />
        </TouchableWithoutFeedback>

        <View style={s.panel}>
          {/* Encabezado con info del admin */}
          <View style={s.headerInfo}>
            <Ionicons name="football-outline" size={20} color="#2aa26d" />
            <View style={{ flex: 1 }}>
              <Text style={s.complexName} numberOfLines={1}>
                {complexName || 'Mi complejo'}
              </Text>
              {!!email && <Text style={s.email} numberOfLines={1}>{email}</Text>}
            </View>
          </View>

          <View style={s.divider} />

          {/* Acciones */}
          <Item icon="today-outline" label="Reservas de hoy" onPress={goHoy} />
          <Item icon="calendar-outline" label="Próximas reservas" onPress={goProximas} />
          <Item icon="add-circle-outline" label="Crear reserva" onPress={goCrear} />
          <Item icon="business-outline" label="Mi complejo" onPress={goComplejo} />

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
    position: 'absolute',
    top: 56,
    right: 10,
    width: 270,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  headerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  complexName: { fontWeight: '900', fontSize: 16, color: '#111' },
  email: { color: '#666', fontSize: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  itemText: { flex: 1, fontWeight: '700', color: '#111' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8, borderRadius: 1 },
});
