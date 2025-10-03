// // src/isAdmin/screens/AdminHomeScreen.js
// import React, { useEffect, useMemo, useState } from 'react';
// import {
//   View, Text, StyleSheet, TouchableOpacity,
//   FlatList, ActivityIndicator, Alert, TouchableWithoutFeedback
// } from 'react-native';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import {
//   collection, onSnapshot, query, where, orderBy, doc, getDoc
// } from 'firebase/firestore';
// import { db, auth } from '../../services/firebase';
// import {
//   dateToISO, listenCountHoy, listenCountFuturas, cancelarReserva, ESTADOS_ACTIVOS
// } from '../../services/reservas';

// const ACCENT = '#2aa26d';
// const pad2 = (n) => String(n).padStart(2, '0');
// const normalizeHora = (h) => {
//   const m = String(h).match(/^(\d{1,2}):(\d{2})$/); if (!m) return h;
//   return `${pad2(Number(m[1]))}:${m[2]}`;
// };
// const nowHHMM = () => {
//   const d = new Date();
//   return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
// };

// async function resolveComplexIdFromUser() {
//   const uid = auth.currentUser?.uid; if (!uid) return null;
//   const snap = await getDoc(doc(db, 'users', uid));
//   if (!snap.exists()) return null;
//   const u = snap.data() || {};
//   return (u.isAdmin === true && Array.isArray(u.adminOf) && u.adminOf[0]) ? String(u.adminOf[0]) : null;
// }

// export default function AdminHomeScreen() {
//   const navigation = useNavigation();
//   const route = useRoute();
//   const complexIdParam = route.params?.complexId || null;

//   const [complexId, setComplexId] = useState(complexIdParam);
//   const [resolving, setResolving] = useState(!complexIdParam);

//   // hoy
//   const [loadingHoy, setLoadingHoy] = useState(true);
//   const [reservasHoy, setReservasHoy] = useState([]);

//   // proximas
//   const [loadingProx, setLoadingProx] = useState(true);
//   const [proximasArr, setProximasArr] = useState([]);

//   // contadores en vivo
//   const [countHoy, setCountHoy] = useState(0);
//   const [countFuturas, setCountFuturas] = useState(0);

//   useEffect(() => { navigation.setOptions({ title: 'Panel admin' }); }, [navigation]);

//   // Resolver complexId si no vino por params
//   useEffect(() => {
//     if (complexId) return;
//     let alive = true;
//     (async () => {
//       setResolving(true);
//       const id = await resolveComplexIdFromUser();
//       if (alive) { setComplexId(id); setResolving(false); }
//     })();
//     return () => { alive = false; };
//   }, [complexId]);

//   // ====== LISTA HOY (cualquier estado) ======
//   useEffect(() => {
//     if (!complexId) return;
//     const hoy = dateToISO(new Date());
//     const qref = query(
//       collection(db, 'complejos', complexId, 'reservas'),
//       where('fecha', '==', hoy),
//       orderBy('hora', 'asc')
//     );
//     const unsub = onSnapshot(qref, (sn) => {
//       setReservasHoy(sn.docs.map((d) => ({ id: d.id, ...d.data() })));
//       setLoadingHoy(false);
//     }, () => setLoadingHoy(false));
//     return unsub;
//   }, [complexId]);

//   // ====== LISTA PRÓXIMAS (activas) ======
//   useEffect(() => {
//     if (!complexId) return;
//     const hoy = dateToISO(new Date());
//     const hhmm = nowHHMM();

//     let hoyResto = [];
//     let futuro = [];

//     const push = () => {
//       const soloHoyRestante = hoyResto.filter((r) => normalizeHora(r.hora) > hhmm);
//       setProximasArr([...soloHoyRestante, ...futuro]);
//       setLoadingProx(false);
//     };

//     // A) resto de hoy (activas)
//     const qA = query(
//       collection(db, 'complejos', complexId, 'reservas'),
//       where('fecha', '==', hoy),
//       where('estado', 'in', ESTADOS_ACTIVOS),
//       orderBy('hora', 'asc')
//     );
//     const unsubA = onSnapshot(qA, (sn) => {
//       hoyResto = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//       push();
//     }, () => setLoadingProx(false));

//     // B) > hoy (activas)
//     const qB = query(
//       collection(db, 'complejos', complexId, 'reservas'),
//       where('fecha', '>', hoy),
//       where('estado', 'in', ESTADOS_ACTIVOS),
//       orderBy('fecha', 'asc'),
//       orderBy('hora', 'asc')
//     );
//     const unsubB = onSnapshot(qB, (sn) => {
//       futuro = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//       push();
//     }, () => setLoadingProx(false));

//     return () => { try { unsubA(); } catch {} try { unsubB(); } catch {}; };
//   }, [complexId]);

//   // ====== CONTADORES EN VIVO ======
//   useEffect(() => {
//     if (!complexId) return;
//     const offA = listenCountHoy({ complejoId: complexId, onChange: setCountHoy });
//     const offB = listenCountFuturas({ complejoId: complexId, onChange: setCountFuturas });
//     return () => { try { offA(); } catch {} try { offB(); } catch {} };
//   }, [complexId]);

//   // ====== MEMOS (siempre antes de returns condicionales) ======
//   const hoyOrdenadas = useMemo(
//     () => [...reservasHoy].sort((a, b) =>
//       String(normalizeHora(a.hora)).localeCompare(String(normalizeHora(b.hora)))
//     ),
//     [reservasHoy]
//   );

//   const proximasOrdenadas = useMemo(
//     () => [...proximasArr].sort((a, b) => {
//       const ak = `${a.fecha}|${normalizeHora(a.hora)}`;
//       const bk = `${b.fecha}|${normalizeHora(b.hora)}`;
//       return ak.localeCompare(bk);
//     }),
//     [proximasArr]
//   );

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
//             try { await cancelarReserva({ complejoId: complexId, reservaId: it.id }); }
//             catch (e) { Alert.alert('Error', String(e?.message || e)); }
//           },
//         },
//       ]
//     );
//   };

//   const goCrearReserva = () => {
//     navigation.navigate('AdminReservas', { complexId });
//   };

//   if (resolving) return <Center text="Cargando complejo…" />;
//   if (!complexId) return <Center text="Este usuario no administra ningún complejo." error />;

//   return (
//     <View style={s.container}>
//       {/* ====== HOY ====== */}
//       <HeaderRow
//         title={`Reservas de hoy${countHoy ? ` (${countHoy})` : ''}`}
//         onSee={() => navigation.navigate('AdminReservasLista', { scope: 'today', complexId })}
//       />

//       {loadingHoy ? (
//         <Center text="Cargando…" />
//       ) : (
//         <FlatList
//           data={hoyOrdenadas}
//           keyExtractor={(it) => it.id}
//           ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//           renderItem={({ item }) => (
//             <ReservaCard item={item} onCancel={() => onCancel(item)} />
//           )}
//           ListEmptyComponent={<Text style={s.muted}>Sin reservas hoy.</Text>}
//           contentContainerStyle={{ paddingVertical: 8 }}
//         />
//       )}

//       {/* ====== PRÓXIMAS ====== */}
//       <HeaderRow
//         title={`Próximas${countFuturas ? ` (${countFuturas})` : ''}`}
//         onSee={() => navigation.navigate('AdminReservasLista', { scope: 'future', complexId })}
//         extraTop
//       />

//       {loadingProx ? (
//         <Center text="Cargando…" />
//       ) : (
//         <FlatList
//           data={proximasOrdenadas}
//           keyExtractor={(it) => it.id}
//           ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//           renderItem={({ item }) => (
//             <ReservaCard item={item} onCancel={() => onCancel(item)} />
//           )}
//           ListEmptyComponent={<Text style={s.muted}>Sin reservas próximas.</Text>}
//           contentContainerStyle={{ paddingVertical: 8 }}
//         />
//       )}

//       {/* FAB: Crear reserva */}
//       <TouchableOpacity style={s.fab} onPress={goCrearReserva} activeOpacity={0.9}>
//         <Text style={s.fabTxt}>+ Crear</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// function HeaderRow({ title, onSee, extraTop }) {
//   return (
//     <View style={[s.row, extraTop && { marginTop: 8 }]}>
//       <Text style={s.h2}>{title}</Text>
//       <TouchableOpacity onPress={onSee} style={s.btnSee}>
//         <Text style={s.btnSeeTxt}>Ver</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// function ReservaCard({ item, onCancel }) {
//   const [yyyy, mm, dd] = String(item.fecha || '').split('-');
//   const dm = `${dd}/${mm}`;
//   const hora = normalizeHora(item.hora);
//   const tipo = item.tipo;
//   const nombre = item.fullName || item.nombre || item.displayName || 'Sin nombre';
//   const tel = item.telefono || item.phone || '';
//   const estado = (item.estado || '').toUpperCase();
//   const cancelada = item.estado === 'cancelada';

//   return (
//     <TouchableWithoutFeedback onLongPress={onCancel}>
//       <View style={s.card}>
//         <View style={{ width: 70, alignItems: 'center' }}>
//           <Text style={s.hora}>{hora}</Text>
//           <Text style={s.fechaSm}>{dm}</Text>
//         </View>
//         <View style={{ flex: 1, paddingRight: 8 }}>
//           <Text style={s.titleLine}>F{tipo} — {nombre}</Text>
//           {!!tel && <Text style={s.muted}>{tel}</Text>}
//         </View>
//         <View style={s.rightCol}>
//           <View style={[s.badge, cancelada ? s.badgeCancel : s.badgeDefault]}>
//             <Text style={s.badgeTxt}>{estado}</Text>
//           </View>
//           {!cancelada && (
//             <TouchableOpacity style={s.btnCancel} onPress={onCancel}>
//               <Text style={s.btnCancelTxt}>Cancelar</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       </View>
//     </TouchableWithoutFeedback>
//   );
// }

// function Center({ text, error }) {
//   return (
//     <View style={s.center}>
//       <ActivityIndicator />
//       <Text style={[s.muted, error && { color: '#b00', fontWeight: '800' }]}>{text}</Text>
//     </View>
//   );
// }

// const s = StyleSheet.create({
//   container: { flex: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
//   row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
//   h2: { fontWeight: '800', fontSize: 18 },
//   muted: { color: '#666' },

//   btnSee: { backgroundColor: ACCENT, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
//   btnSeeTxt: { color: '#fff', fontWeight: '900' },

//   card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 12 },
//   hora: { fontWeight: '900', color: '#111', fontSize: 16 },
//   fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
//   titleLine: { color: '#111', fontSize: 14 },

//   rightCol: { alignItems: 'flex-end', gap: 8, width: 128 },
//   badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
//   badgeDefault: { backgroundColor: '#eef' },
//   badgeCancel: { backgroundColor: '#fdeaea' },
//   badgeTxt: { fontWeight: '900', color: '#111' },

//   btnCancel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#f1c', backgroundColor: '#fee' },
//   btnCancelTxt: { color: '#b00', fontWeight: '800' },

//   center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },

//   // Botón flotante "Crear"
//   fab: {
//     position: 'absolute',
//     right: 16,
//     bottom: 16,
//     backgroundColor: ACCENT,
//     paddingHorizontal: 18,
//     paddingVertical: 12,
//     borderRadius: 999,
//     shadowColor: '#000',
//     shadowOpacity: 0.2,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 3 },
//     elevation: 5,
//   },
//   fabTxt: { color: '#fff', fontWeight: '900' },
// });


// src/isAdmin/screens/AdminHomeScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, ActivityIndicator, Alert, TouchableWithoutFeedback
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  collection, onSnapshot, query, where, orderBy, doc, getDoc
} from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import {
  dateToISO, listenCountHoy, listenCountFuturas, cancelarReserva, ESTADOS_ACTIVOS
} from '../../services/reservas';

const ACCENT = '#2aa26d';
const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/); if (!m) return h;
  return `${pad2(Number(m[1]))}:${m[2]}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

async function resolveComplexIdFromUser() {
  const uid = auth.currentUser?.uid; if (!uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const u = snap.data() || {};
  return (u.isAdmin === true && Array.isArray(u.adminOf) && u.adminOf[0]) ? String(u.adminOf[0]) : null;
}

export default function AdminHomeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const complexIdParam = route.params?.complexId || null;

  const [complexId, setComplexId] = useState(complexIdParam);
  const [resolving, setResolving] = useState(!complexIdParam);

  // hoy (SOLO activas)
  const [loadingHoy, setLoadingHoy] = useState(true);
  const [reservasHoy, setReservasHoy] = useState([]);

  // proximas (SOLO activas)
  const [loadingProx, setLoadingProx] = useState(true);
  const [proximasArr, setProximasArr] = useState([]);

  // contadores en vivo
  const [countHoy, setCountHoy] = useState(0);
  const [countFuturas, setCountFuturas] = useState(0);

  useEffect(() => { navigation.setOptions({ title: 'Panel admin' }); }, [navigation]);

  // Resolver complexId si no vino por params
  useEffect(() => {
    if (complexId) return;
    let alive = true;
    (async () => {
      setResolving(true);
      const id = await resolveComplexIdFromUser();
      if (alive) { setComplexId(id); setResolving(false); }
    })();
    return () => { alive = false; };
  }, [complexId]);

  // ====== LISTA HOY (SOLO ESTADOS ACTIVOS) ======
  useEffect(() => {
    if (!complexId) return;
    const hoy = dateToISO(new Date());
    const qref = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '==', hoy),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('hora', 'asc')
    );
    const unsub = onSnapshot(qref, (sn) => {
      setReservasHoy(sn.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadingHoy(false);
    }, () => setLoadingHoy(false));
    return unsub;
  }, [complexId]);

  // ====== LISTA PRÓXIMAS (activas) ======
  useEffect(() => {
    if (!complexId) return;
    const hoy = dateToISO(new Date());
    const hhmm = nowHHMM();

    let hoyResto = [];
    let futuro = [];

    const push = () => {
      const soloHoyRestante = hoyResto.filter((r) => normalizeHora(r.hora) > hhmm);
      setProximasArr([...soloHoyRestante, ...futuro]);
      setLoadingProx(false);
    };

    // A) resto de hoy (activas)
    const qA = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '==', hoy),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('hora', 'asc')
    );
    const unsubA = onSnapshot(qA, (sn) => {
      hoyResto = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      push();
    }, () => setLoadingProx(false));

    // B) > hoy (activas)
    const qB = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '>', hoy),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('fecha', 'asc'),
      orderBy('hora', 'asc')
    );
    const unsubB = onSnapshot(qB, (sn) => {
      futuro = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      push();
    }, () => setLoadingProx(false));

    return () => { try { unsubA(); } catch {} try { unsubB(); } catch {}; };
  }, [complexId]);

  // ====== CONTADORES EN VIVO ======
  useEffect(() => {
    if (!complexId) return;
    const offA = listenCountHoy({ complejoId: complexId, onChange: setCountHoy });
    const offB = listenCountFuturas({ complejoId: complexId, onChange: setCountFuturas });
    return () => { try { offA(); } catch {} try { offB(); } catch {} };
  }, [complexId]);

  // ====== MEMOS (siempre antes de returns condicionales) ======
  const hoyOrdenadas = useMemo(
    () => [...reservasHoy].sort((a, b) =>
      String(normalizeHora(a.hora)).localeCompare(String(normalizeHora(b.hora)))
    ),
    [reservasHoy]
  );

  const proximasOrdenadas = useMemo(
    () => [...proximasArr].sort((a, b) => {
      const ak = `${a.fecha}|${normalizeHora(a.hora)}`;
      const bk = `${b.fecha}|${normalizeHora(b.hora)}`;
      return ak.localeCompare(bk);
    }),
    [proximasArr]
  );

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
            // No hace falta quitarla a mano: el snapshot filtra 'in' y desaparece sola.
          },
        },
      ]
    );
  };

  const goCrearReserva = () => {
    navigation.navigate('AdminReservas', { complexId });
  };

  if (resolving) return <Center text="Cargando complejo…" />;
  if (!complexId) return <Center text="Este usuario no administra ningún complejo." error />;

  return (
    <View style={s.container}>
      {/* ====== HOY (solo activas) ====== */}
      <HeaderRow
        title={`Reservas de hoy${countHoy ? ` (${countHoy})` : ''}`}
        onSee={() => navigation.navigate('AdminReservasLista', { scope: 'today', complexId })}
      />

      {loadingHoy ? (
        <Center text="Cargando…" />
      ) : (
        <FlatList
          data={hoyOrdenadas}
          keyExtractor={(it) => it.id}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => (
            <ReservaCard item={item} onCancel={() => onCancel(item)} />
          )}
          ListEmptyComponent={<Text style={s.muted}>Sin reservas hoy.</Text>}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}

      {/* ====== PRÓXIMAS (solo activas) ====== */}
      <HeaderRow
        title={`Próximas${countFuturas ? ` (${countFuturas})` : ''}`}
        onSee={() => navigation.navigate('AdminReservasLista', { scope: 'future', complexId })}
        extraTop
      />

      {loadingProx ? (
        <Center text="Cargando…" />
      ) : (
        <FlatList
          data={proximasOrdenadas}
          keyExtractor={(it) => it.id}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => (
            <ReservaCard item={item} onCancel={() => onCancel(item)} />
          )}
          ListEmptyComponent={<Text style={s.muted}>Sin reservas próximas.</Text>}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}

      {/* FAB: Crear reserva */}
      <TouchableOpacity style={s.fab} onPress={goCrearReserva} activeOpacity={0.9}>
        <Text style={s.fabTxt}>+ Crear</Text>
      </TouchableOpacity>
    </View>
  );
}

function HeaderRow({ title, onSee, extraTop }) {
  return (
    <View style={[s.row, extraTop && { marginTop: 8 }]}>
      <Text style={s.h2}>{title}</Text>
      <TouchableOpacity onPress={onSee} style={s.btnSee}>
        <Text style={s.btnSeeTxt}>Ver</Text>
      </TouchableOpacity>
    </View>
  );
}

function ReservaCard({ item, onCancel }) {
  const [yyyy, mm, dd] = String(item.fecha || '').split('-');
  const dm = `${dd}/${mm}`;
  const hora = normalizeHora(item.hora);
  const tipo = item.tipo;
  const nombre = item.fullName || item.nombre || item.displayName || 'Sin nombre';
  const tel = item.telefono || item.phone || '';
  const estado = (item.estado || '').toUpperCase();

  return (
    <TouchableWithoutFeedback onLongPress={onCancel}>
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
          <TouchableOpacity style={s.btnCancel} onPress={onCancel}>
            <Text style={s.btnCancelTxt}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

function Center({ text, error }) {
  return (
    <View style={s.center}>
      <ActivityIndicator />
      <Text style={[s.muted, error && { color: '#b00', fontWeight: '800' }]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  h2: { fontWeight: '800', fontSize: 18 },
  muted: { color: '#666' },

  btnSee: { backgroundColor: ACCENT, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  btnSeeTxt: { color: '#fff', fontWeight: '900' },

  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 12 },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111', fontSize: 14 },

  rightCol: { alignItems: 'flex-end', gap: 8, width: 128 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
  badgeDefault: { backgroundColor: '#eef' },
  badgeTxt: { fontWeight: '900', color: '#111' },

  btnCancel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#f1c', backgroundColor: '#fee' },
  btnCancelTxt: { color: '#b00', fontWeight: '800' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },

  // Botón flotante "Crear"
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  fabTxt: { color: '#fff', fontWeight: '900' },
});
