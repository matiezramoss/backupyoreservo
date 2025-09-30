// // src/isAdmin/screens/AdminReservasListaScreen.js
// import React, { useEffect, useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   FlatList,
//   TouchableOpacity,
//   Alert,
//   ActivityIndicator,
//   TouchableWithoutFeedback,
// } from 'react-native';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import {
//   collection,
//   onSnapshot,
//   orderBy,
//   query,
//   where,
// } from 'firebase/firestore';
// import { db } from '../../services/firebase';
// import {
//   cancelarReserva,
//   dateToISO,
//   ESTADOS_ACTIVOS,
// } from '../../services/reservas';

// /**
//  * @typedef {Object} Reserva
//  * @property {string} id
//  * @property {string} fecha      // 'YYYY-MM-DD'
//  * @property {string|number} tipo
//  * @property {string} hora       // 'HH:MM'
//  * @property {string=} estado    // 'pending' | 'confirmada' | 'cancelada'
//  * @property {string=} fullName
//  * @property {string=} nombre
//  * @property {string=} displayName
//  * @property {string=} telefono
//  * @property {string=} phone
//  */

// const pad2 = (n) => String(n).padStart(2, '0');
// const normalizeHora = (h) => {
//   const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
//   if (!m) return h;
//   return `${pad2(Number(m[1]))}:${m[2]}`;
// };
// const nowHHMM = () => {
//   const d = new Date();
//   return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
// };

// export default function AdminReservasListaScreen() {
//   const navigation = useNavigation();
//   const route = useRoute();
//   const scope = route.params?.scope === 'future' ? 'future' : 'today';
//   const complexId = route.params?.complexId;

//   const [loading, setLoading] = useState(true);
//   /** @type {[Reserva[], React.Dispatch<React.SetStateAction<Reserva[]>>]} */
//   // @ts-ignore - JSDoc typing for JS project
//   const [arr, setArr] = useState([]);

//   // título dinámico por scope
//   useEffect(() => {
//     navigation.setOptions({
//       title: scope === 'future' ? 'Reservas siguientes' : 'Reservas de hoy',
//     });
//   }, [navigation, scope]);

//   useEffect(() => {
//     if (!complexId) return;
//     const hoy = dateToISO(new Date());
//     const hhmm = nowHHMM();

//     /** @type {Array<() => void>} */
//     let unsubs = [];

//     if (scope === 'today') {
//       // Todas las reservas de hoy (cualquier estado), ordenadas por hora
//       const qref = query(
//         collection(db, 'complejos', complexId, 'reservas'),
//         where('fecha', '==', hoy),
//         orderBy('hora', 'asc')
//       );
//       const u = onSnapshot(
//         qref,
//         (sn) => {
//           /** @type {Reserva[]} */
//           const data = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//           setArr(data);
//           setLoading(false);
//         },
//         () => setLoading(false)
//       );
//       unsubs.push(u);
//     } else {
//       // FUTURAS:
//       // A) resto de hoy con hora > ahora (solo activas)
//       const qA = query(
//         collection(db, 'complejos', complexId, 'reservas'),
//         where('fecha', '==', hoy),
//         where('estado', 'in', ESTADOS_ACTIVOS),
//         orderBy('hora', 'asc')
//       );
//       // B) fechas > hoy (solo activas)
//       const qB = query(
//         collection(db, 'complejos', complexId, 'reservas'),
//         where('fecha', '>', hoy),
//         where('estado', 'in', ESTADOS_ACTIVOS),
//         orderBy('fecha', 'asc'),
//         orderBy('hora', 'asc')
//       );

//       /** @type {Reserva[]} */
//       let hoyResto = [];
//       /** @type {Reserva[]} */
//       let futuro = [];

//       const push = () => {
//         const soloHoyRestante = hoyResto.filter(
//           (r) => normalizeHora(r.hora) > hhmm
//         );
//         setArr([...soloHoyRestante, ...futuro]);
//         setLoading(false);
//       };

//       unsubs.push(
//         onSnapshot(
//           qA,
//           (sn) => {
//             hoyResto = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//             push();
//           },
//           () => setLoading(false)
//         )
//       );

//       unsubs.push(
//         onSnapshot(
//           qB,
//           (sn) => {
//             futuro = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//             push();
//           },
//           () => setLoading(false)
//         )
//       );
//     }

//     return () => {
//       unsubs.forEach((u) => {
//         try {
//           u();
//         } catch {}
//       });
//       unsubs = [];
//     };
//   }, [complexId, scope]);

//   const onCancel = (it) => {
//     Alert.alert(
//       'Cancelar reserva',
//       `¿Cancelar ${it.fecha} ${normalizeHora(it.hora)} (F${it.tipo})?`,
//       [
//         { text: 'No', style: 'cancel' },
//         {
//           text: 'Sí, cancelar',
//           style: 'destructive',
//           onPress: async () => {
//             try {
//               await cancelarReserva({ complejoId: complexId, reservaId: it.id });
//             } catch (e) {
//               Alert.alert('Error', String(e?.message || e));
//             }
//           },
//         },
//       ]
//     );
//   };


//   /** @type {Reserva[]} */
//   const sorted = useMemo(() => {
//     // Para 'future' ya vienen por fecha/hora; normalizamos por seguridad
//     return [...arr].sort((a, b) => {
//       const ak = `${a.fecha}|${normalizeHora(a.hora)}`;
//       const bk = `${b.fecha}|${normalizeHora(b.hora)}`;
//       return ak.localeCompare(bk);
//     });
//   }, [arr]);



//   if (!complexId) {
//     return (
//       <View style={s.center}>
//         <Text style={s.error}>Falta complexId en la ruta.</Text>
//       </View>
//     );
//   }
  
//   if (loading) {
//     return (
//       <View style={s.center}>
//         <ActivityIndicator />
//         <Text style={s.muted}>Cargando…</Text>
//       </View>
//     );
//   }
  

//   return (
//     <View style={s.container}>
//       <FlatList
//         data={sorted}
//         keyExtractor={(it) => it.id}
//         ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//         renderItem={({ item }) => <ReservaItem it={item} onCancel={onCancel} />}
//         ListEmptyComponent={
//           <Text style={s.muted}>
//             {scope === 'future' ? 'Sin reservas próximas.' : 'Sin reservas hoy.'}
//           </Text>
//         }
//         contentContainerStyle={{ paddingVertical: 8 }}
//       />

//       <Text style={s.tip}>
//         Tip: mantené presionada una tarjeta para cancelar.
//       </Text>
//     </View>
//   );
// }

// /**
//  * @param {{ it: Reserva, onCancel: (it: Reserva) => void }} props
//  */
// function ReservaItem({ it, onCancel }) {
//   const [yyyy, mm, dd] = String(it.fecha || '').split('-');
//   const dm = `${dd}/${mm}`;
//   const hora = normalizeHora(it.hora);
//   const tipo = it.tipo;
//   const nombre = it.fullName || it.nombre || it.displayName || 'Sin nombre';
//   const tel = it.telefono || it.phone || '';
//   const estado = (it.estado || '').toUpperCase();
//   const cancelada = it.estado === 'cancelada';

//   return (
//     <TouchableWithoutFeedback onLongPress={() => onCancel(it)}>
//       <View style={s.card}>
//         {/* Hora/fecha */}
//         <View style={{ width: 70, alignItems: 'center' }}>
//           <Text style={s.hora}>{hora}</Text>
//           <Text style={s.fechaSm}>{dm}</Text>
//         </View>

//         {/* Info */}
//         <View style={{ flex: 1, paddingRight: 8 }}>
//           <Text style={s.titleLine}>F{tipo} — {nombre}</Text>
//           {!!tel && <Text style={s.muted}>{tel}</Text>}
//         </View>

//         {/* Estado + Botón cancelar */}
//         <View style={s.rightCol}>
//           <View style={[s.badge, cancelada ? s.badgeCancel : s.badgeDefault]}>
//             <Text style={s.badgeTxt}>{estado}</Text>
//           </View>
//           {!cancelada && (
//             <TouchableOpacity style={s.btnCancel} onPress={() => onCancel(it)}>
//               <Text style={s.btnCancelTxt}>Cancelar</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       </View>
//     </TouchableWithoutFeedback>
//   );
// }

// const s = StyleSheet.create({
//   container: { flex: 1, padding: 16 },
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
//   muted: { color: '#666' },
//   error: { color: '#b00', fontWeight: '800' },

//   card: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//     backgroundColor: '#fff',
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: '#eee',
//     padding: 12,
//   },
//   hora: { fontWeight: '900', color: '#111', fontSize: 16 },
//   fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
//   titleLine: { color: '#111', fontSize: 14 },

//   rightCol: { alignItems: 'flex-end', gap: 8, width: 128 },
//   badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
//   badgeDefault: { backgroundColor: '#eef' },
//   badgeCancel: { backgroundColor: '#fdeaea' },
//   badgeTxt: { fontWeight: '900', color: '#111' },

//   btnCancel: {
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#f1c',
//     backgroundColor: '#fee',
//   },
//   btnCancelTxt: { color: '#b00', fontWeight: '800' },

//   tip: { textAlign: 'center', marginTop: 8, color: '#666' },
// });

// src/isAdmin/screens/AdminReservasListaScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, ActivityIndicator, TouchableWithoutFeedback
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { cancelarReserva, dateToISO, ESTADOS_ACTIVOS } from '../../services/reservas';

const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  return `${pad2(Number(m[1]))}:${m[2]}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export default function AdminReservasListaScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const scope = route.params?.scope === 'future' ? 'future' : 'today';
  const complexId = route.params?.complexId;

  const [loading, setLoading] = useState(true);
  const [arr, setArr] = useState([]);

  useEffect(() => {
    navigation.setOptions({
      title: scope === 'future' ? 'Reservas siguientes' : 'Reservas de hoy',
    });
  }, [navigation, scope]);

  useEffect(() => {
    if (!complexId) return;
    const hoy = dateToISO(new Date());
    const hhmm = nowHHMM();

    let unsubs = [];

    if (scope === 'today') {
      // HOY: solo activas; al cancelar desaparecen
      const qref = query(
        collection(db, 'complejos', complexId, 'reservas'),
        where('fecha', '==', hoy),
        where('estado', 'in', ESTADOS_ACTIVOS),
        orderBy('hora', 'asc')
      );
      const u = onSnapshot(
        qref,
        (sn) => {
          setArr(sn.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLoading(false);
        },
        () => setLoading(false)
      );
      unsubs.push(u);
    } else {
      // FUTURAS: resto de hoy (hora > ahora) + > hoy — ambas solo activas
      const qA = query(
        collection(db, 'complejos', complexId, 'reservas'),
        where('fecha', '==', hoy),
        where('estado', 'in', ESTADOS_ACTIVOS),
        orderBy('hora', 'asc')
      );
      const qB = query(
        collection(db, 'complejos', complexId, 'reservas'),
        where('fecha', '>', hoy),
        where('estado', 'in', ESTADOS_ACTIVOS),
        orderBy('fecha', 'asc'),
        orderBy('hora', 'asc')
      );

      let hoyResto = [];
      let futuro = [];

      const push = () => {
        const soloHoyRestante = hoyResto.filter((r) => normalizeHora(r.hora) > hhmm);
        setArr([...soloHoyRestante, ...futuro]);
        setLoading(false);
      };

      unsubs.push(
        onSnapshot(qA, (sn) => { hoyResto = sn.docs.map((d) => ({ id: d.id, ...d.data() })); push(); }, () => setLoading(false))
      );
      unsubs.push(
        onSnapshot(qB, (sn) => { futuro = sn.docs.map((d) => ({ id: d.id, ...d.data() })); push(); }, () => setLoading(false))
      );
    }

    return () => { unsubs.forEach((u) => { try { u(); } catch {} }); unsubs = []; };
  }, [complexId, scope]);

  const onCancel = (it) => {
    Alert.alert(
      'Cancelar reserva',
      `¿Cancelar ${it.fecha} ${normalizeHora(it.hora)} (F${it.tipo})?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            try { await cancelarReserva({ complejoId: complexId, reservaId: it.id }); }
            catch (e) { Alert.alert('Error', String(e?.message || e)); }
          },
        },
      ]
    );
  };
    const sorted = useMemo(() => {
    return [...arr].sort((a, b) => {
      const ak = `${a.fecha}|${normalizeHora(a.hora)}`;
      const bk = `${b.fecha}|${normalizeHora(b.hora)}`;
      return ak.localeCompare(bk);
    });
  }, [arr]);

  if (!complexId) {
    return (
      <View style={s.center}>
        <Text style={s.error}>Falta complexId en la ruta.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={s.muted}>Cargando…</Text>
      </View>
    );
  }



  return (
    <View style={s.container}>
      <FlatList
        data={sorted}
        keyExtractor={(it) => it.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => <ReservaItem it={item} onCancel={onCancel} />}
        ListEmptyComponent={
          <Text style={s.muted}>
            {scope === 'future' ? 'Sin reservas próximas.' : 'Sin reservas hoy.'}
          </Text>
        }
        contentContainerStyle={{ paddingVertical: 8 }}
      />

      <Text style={s.tip}>Tip: mantené presionada una tarjeta para cancelar.</Text>
    </View>
  );
}

function ReservaItem({ it, onCancel }) {
  const [yyyy, mm, dd] = String(it.fecha || '').split('-');
  const dm = `${dd}/${mm}`;
  const hora = normalizeHora(it.hora);
  const tipo = it.tipo;
  const nombre = it.fullName || it.nombre || it.displayName || 'Sin nombre';
  const tel = it.telefono || it.phone || '';
  const estado = (it.estado || '').toUpperCase();

  return (
    <TouchableWithoutFeedback onLongPress={() => onCancel(it)}>
      <View style={s.card}>
        <View style={{ width: 70, alignItems: 'center' }}>
          <Text style={s.hora}>{hora}</Text>
          <Text style={s.fechaSm}>{dm}</Text>
        </View>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={s.titleLine}>F{tipo} — {nombre}</Text>
          {!!tel && <Text style={s.muted}>{tel}</Text>}
        </View>
        <View style={s.rightCol}>
          <View style={[s.badge, s.badgeDefault]}>
            <Text style={s.badgeTxt}>{estado}</Text>
          </View>
          <TouchableOpacity style={s.btnCancel} onPress={() => onCancel(it)}>
            <Text style={s.btnCancelTxt}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  error: { color: '#b00', fontWeight: '800' },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
  },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111', fontSize: 14 },

  rightCol: { alignItems: 'flex-end', gap: 8, width: 128 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
  badgeDefault: { backgroundColor: '#eef' },
  badgeTxt: { fontWeight: '900', color: '#111' },

  btnCancel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#f1c', backgroundColor: '#fee' },
  btnCancelTxt: { color: '#b00', fontWeight: '800' },

  tip: { textAlign: 'center', marginTop: 8, color: '#666' },
});
