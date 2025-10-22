// // src/isCheck/CheckNavigator.js
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import { getAuth, signOut } from 'firebase/auth';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   limit,
//   onSnapshot,
//   orderBy,
//   query,
//   runTransaction,
//   serverTimestamp,
//   updateDoc,
//   where
// } from 'firebase/firestore';
// import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
// import {
//   ActivityIndicator,
//   Alert,
//   FlatList,
//   Linking,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native';
// import { useAuth } from '../context/AuthProvider';
// import { db } from '../services/firebase';

// const Stack = createNativeStackNavigator();

// const badgeColor = (estado) =>
//   estado === 'approved' ? '#A7E6B5'
//   : estado === 'rejected' ? '#F4A7A7'
//   : '#F5D565';

// const money = (n) => {
//   const x = Number(n || 0);
//   try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
//   catch { return `$${x}`; }
// };

// // --- helpers ---
// const normalizeHour = (h) => {
//   if (!h) return h;
//   const m = String(h).match(/^(\d{1,2}):(\d{2})/);
//   if (!m) return h;
//   const hh = String(m[1]).padStart(2, '0');
//   const mm = String(m[2]).padStart(2, '0');
//   return `${hh}:${mm}`;
// };

// const slugify = (s) => {
//   if (s == null) return null;
//   return String(s)
//     .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
//     .toLowerCase()
//     .replace(/[^a-z0-9]+/g, '-')
//     .replace(/^-+|-+$/g, '') || null;
// };

// const todayStr = () => {
//   const d = new Date();
//   const mm = String(d.getMonth() + 1).padStart(2, '0');
//   const dd = String(d.getDate()).padStart(2, '0');
//   return `${d.getFullYear()}-${mm}-${dd}`;
// };
// const addDaysStr = (yyyy_mm_dd, delta) => {
//   if (!yyyy_mm_dd) return yyyy_mm_dd;
//   const [y, m, d] = yyyy_mm_dd.split('-').map(Number);
//   const dt = new Date(y, m - 1, d);
//   dt.setDate(dt.getDate() + delta);
//   const mm = String(dt.getMonth() + 1).padStart(2, '0');
//   const dd = String(dt.getDate()).padStart(2, '0');
//   return `${dt.getFullYear()}-${mm}-${dd}`;
// };

// // Abrir WhatsApp con número y texto (normaliza número)
// const openWhatsAppMessage = ({ phone, text }) => {
//   if (!phone) {
//     Alert.alert('Sin WhatsApp', 'El usuario no tiene un teléfono cargado.');
//     return;
//   }
//   const to = String(phone).replace(/[^\d+]/g, '');
//   const encoded = encodeURIComponent(text || '');
//   const url = `https://wa.me/${to}?text=${encoded}`;
//   Linking.openURL(url).catch(() => {
//     Alert.alert('WhatsApp', 'No pudimos abrir WhatsApp en este dispositivo.');
//   });
// };

// // 🔢 comisión por item (8% del total con piso $3000; siempre sobre total)
// const commissionFor = (it) => {
//   const total = Number(
//     (it?.breakdown?.totalCancha ?? it?.price ?? it?.priceNum ?? 0)
//   ) || 0;
//   const pct = Math.round(total * 0.08);
//   return Math.max(pct, 3000);
// };

// /* =========================
//    LISTA PRINCIPAL (isCheck)
//    ========================= */
// function CheckHomeScreen({ navigation }) {
//   const { user } = useAuth();
//   const [itemsRaw, setItemsRaw] = useState([]);
//   const [loading, setLoading] = useState(true);

//   // Filtros
//   const [selectedDate, setSelectedDate] = useState(null); // por defecto 'todas' Y NO 'HOY'
//   const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'

//   // Botón "Salir"
//   useLayoutEffect(() => {
//     navigation.setOptions({
//       headerRight: () => (
//         <Text
//           onPress={async () => {
//             try {
//               await signOut(getAuth());
//             } catch (e) {
//               Alert.alert('Error', String(e?.message || e));
//             }
//           }}
//           style={{ color: '#b00020', fontWeight: '800' }}
//         >
//           Salir
//         </Text>
//       ),
//     });
//   }, [navigation]);

//   // 🔄 Escucha en tiempo real
//   useEffect(() => {
//     if (!user?.uid) return;

//     const q = query(
//       collection(db, 'checks'),
//       where('estado', 'in', ['pending', 'approved', 'rejected']),
//       orderBy('createdAt', 'desc'),
//       limit(300)
//     );

//     const unsub = onSnapshot(q, (snap) => {
//       const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
//       setItemsRaw(arr);
//       setLoading(false);
//     });

//     return () => unsub();
//   }, [user?.uid]);

//   // Aplico filtros en memoria (no cambia visuales; simple y rápido)
//   const items = useMemo(() => {
//     return itemsRaw.filter((it) => {
//       const fechaOk = selectedDate ? (it?.fecha === selectedDate) : true;
//       const estado = String(it?.estado || 'pending');
//       const estadoOk = statusFilter === 'all' ? true : estado === statusFilter;
//       return fechaOk && estadoOk;
//     });
//   }, [itemsRaw, selectedDate, statusFilter]);

//   // 🧮 Resumen del día (suma comisión de APROBADAS del día seleccionado)
//   const dayApprovedCommission = useMemo(() => {
//     if (!selectedDate) return 0;
//     const arr = itemsRaw.filter(
//       (x) => x?.fecha === selectedDate && String(x?.estado) === 'approved'
//     );
//     return arr.reduce((acc, it) => acc + commissionFor(it), 0);
//   }, [itemsRaw, selectedDate]);

//   // 📚 Lista agrupada por fecha si se muestran "Todas" (se inyectan headers)
//   const listData = useMemo(() => {
//     if (selectedDate) return items;

//     // Agrupar por fecha
//     const by = {};
//     for (const it of items) {
//       const f = it?.fecha || '—';
//       if (!by[f]) by[f] = [];
//       by[f].push(it);
//     }
//     const fechas = Object.keys(by).sort((a, b) => b.localeCompare(a)); // desc

//     const out = [];
//     for (const f of fechas) {
//       const approvedSum = by[f]
//         .filter((x) => String(x?.estado) === 'approved')
//         .reduce((acc, x) => acc + commissionFor(x), 0);
//       out.push({ _header: true, id: `h-${f}`, fecha: f, total: approvedSum });
//       out.push(...by[f]);
//     }
//     return out;
//   }, [items, selectedDate]);

//   const confirmDelete = async (id) => {
//     Alert.alert(
//       'Eliminar solicitud',
//       '¿Querés eliminar esta solicitud? Esta acción no se puede deshacer.',
//       [
//         { text: 'Cancelar', style: 'cancel' },
//         {
//           text: 'Eliminar',
//           style: 'destructive',
//           onPress: async () => {
//             try {
//               await deleteDoc(doc(db, 'checks', id));
//             } catch (e) {
//               Alert.alert('Error', String(e?.message || e));
//             }
//           },
//         },
//       ]
//     );
//   };

//   const renderItem = ({ item }) => {
//     // Encabezado de grupo (solo cuando se muestran "Todas")
//     if (item?._header) {
//       const [y, m, d] = String(item.fecha || '').split('-');
//       const fechaBonita = d && m && y ? `${d}/${m}/${y}` : (item.fecha || '—');
//       return (
//         <View style={styles.groupHeader}>
//           <Text style={styles.groupHeaderDate}>{fechaBonita}</Text>
//           <Text style={styles.groupHeaderTotal}>
//             Comisión (aprobadas): <Text style={{ fontWeight: '900' }}>{money(item.total)}</Text>
//           </Text>
//         </View>
//       );
//     }

//     const estado = String(item?.estado || 'pending');
//     return (
//       <Pressable
//         onPress={() => navigation.navigate('CheckDetail', { id: item.id })}
//         style={[styles.card, { borderLeftWidth: 6, borderLeftColor: badgeColor(estado) }]}
//       >
//         {/* Cabecera con cruz para borrar */}
//         <View style={{ flexDirection: 'row', alignItems: 'center' }}>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.title}>
//               {item?.complejoName || 'Complejo'}
//             </Text>
//             <Text style={[styles.title, { fontSize: 14, color: '#183556' }]}>
//               {item?.fecha ? item.fecha.split('-').reverse().join('/') : ''} — {item?.hora}hs
//             </Text>
//           </View>

//           {/* Botón eliminar */}
//           <Text
//             onPress={() => confirmDelete(item.id)}
//             style={{
//               paddingHorizontal: 6,
//               fontWeight: '900',
//               color: '#b00020',
//               fontSize: 20,
//             }}
//           >
//             ×
//           </Text>
//         </View>

//         <Text style={styles.line}>Usuario: {item?.createdByName || '—'}</Text>
//         <Text style={styles.line}>WhatsApp: {item?.createdByPhone || '—'}</Text>
//         <Text style={styles.line}>A transferir: {money(item?.monto)}</Text>
//         <View style={[styles.badge, { backgroundColor: badgeColor(estado) }]}>
//           <Text style={styles.badgeTxt}>
//             {estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}
//           </Text>
//         </View>
//       </Pressable>
//     );
//   };

//   const FiltroFecha = () => {
//     const isToday = selectedDate === todayStr();
//     const isAll = !selectedDate;

//     return (
//       <View style={styles.filterRow}>
//         <TouchableOpacity
//           onPress={() => setSelectedDate(addDaysStr(selectedDate || todayStr(), -1))}
//           style={[styles.chip, { paddingHorizontal: 10 }]}
//         >
//           <Text style={styles.chipTxt}>{'‹'}</Text>
//         </TouchableOpacity>

//         <View style={[styles.chip, { backgroundColor: '#f2f2f2' }]}>
//           <Text style={[styles.chipTxt, { color: '#183556' }]}>
//             {selectedDate || 'Todas las fechas'}
//           </Text>
//         </View>

//         <TouchableOpacity
//           onPress={() => setSelectedDate(addDaysStr(selectedDate || todayStr(), +1))}
//           style={[styles.chip, { paddingHorizontal: 10 }]}
//         >
//           <Text style={styles.chipTxt}>{'›'}</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => setSelectedDate(todayStr())}
//           style={[styles.chip, { marginLeft: 6 }, isToday && styles.chipActive]}
//         >
//           <Text style={[styles.chipTxt, isToday && styles.chipTxtActive]}>Hoy</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           onPress={() => setSelectedDate(null)}
//           style={[styles.chip, { marginLeft: 6 }, isAll && styles.chipActive]}
//         >
//           <Text style={[styles.chipTxt, isAll && styles.chipTxtActive]}>Todas</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   };

//   const FiltroEstado = () => (
//     <View style={styles.filterRow}>
//       {['all', 'pending', 'approved', 'rejected'].map((k) => {
//         const label = k === 'all' ? 'Todas'
//           : k === 'pending' ? 'Pendientes'
//           : k === 'approved' ? 'Aprobadas'
//           : 'Canceladas';
//         const active = statusFilter === k;
//         return (
//           <TouchableOpacity
//             key={k}
//             onPress={() => setStatusFilter(k)}
//             style={[
//               styles.chip,
//               active && { backgroundColor: '#0a7' },
//             ]}
//           >
//             <Text style={[styles.chipTxt, active && { color: '#fff' }]}>{label}</Text>
//           </TouchableOpacity>
//         );
//       })}
//     </View>
//   );

//   if (loading) {
//     return (
//       <View style={styles.center}>
//         <ActivityIndicator />
//         <Text style={{ marginTop: 8 }}>Cargando…</Text>
//       </View>
//     );
//   }

//   return (
//     <View style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
//       {/* Filtros arriba (no cambian el look base, solo seccionan) */}
//       <FiltroFecha />
//       <FiltroEstado />

//       {/* Resumen del día cuando hay fecha seleccionada */}
//       {!!selectedDate && (
//         <View style={styles.summaryBox}>
//           <Text style={styles.summaryTitle}>Comisión del día (aprobadas)</Text>
//           <Text style={styles.summaryAmount}>{money(dayApprovedCommission)}</Text>
//         </View>
//       )}

//       <FlatList
//         data={listData}
//         keyExtractor={(it) => it?.id || Math.random().toString(36).slice(2)}
//         renderItem={renderItem}
//         ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//         ListEmptyComponent={<Text>No hay solicitudes.</Text>}
//       />
//     </View>
//   );
// }

// /* =========================
//    DETALLE
//    ========================= */
// function CheckDetailScreen({ route = { params: {} }, navigation }) {
//   const { user } = useAuth();
//   const id = route?.params?.id ?? null;

//   const [loading, setLoading] = useState(true);
//   const [it, setIt] = useState(null);

//   // ✍️ Editor de WhatsApp
//   const [waText, setWaText] = useState('');

//   // 🔄 Escucha del documento individual
//   useEffect(() => {
//     if (!id) {
//       setLoading(false);
//       return;
//     }
//     const unsub = onSnapshot(doc(db, 'checks', id), (snap) => {
//       if (snap.exists()) {
//         const next = { id: snap.id, ...snap.data() };
//         setIt(next);

//         // Autocompleta el mensaje solo si está vacío (evita pisar si el revisor ya editó)
//         if (!waText) {
//           const t = buildWhatsMsg('confirm', next);
//           setWaText(t);
//         }
//       }
//       setLoading(false);
//     });
//     return () => unsub();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [id]);

//   // Normalización de tipo y key (acepta número o slug)
//   const tipoOut = useMemo(() => {
//     if (it?.tipo == null) return null;
//     if (typeof it.tipo === 'number') return it.tipo;
//     const m = String(it.tipo).match(/^\s*(?:f)?(\d{1,2})\s*$/i); // "5" / "F5"
//     if (m) return Number(m[1]);
//     const slug = slugify(it.tipo); // "padel", "futbol-8", etc.
//     return slug || null;
//   }, [it?.tipo]);

//   const reservaKey = useMemo(() => {
//     if (!it?.fecha || !it?.hora || tipoOut == null) return null;
//     const hora = normalizeHour(it.hora);
//     return `${it.fecha}|${tipoOut}|${hora}`;
//   }, [it?.fecha, it?.hora, tipoOut]);

//   // === Escucha de disponibilidad en tiempo real ===
//   const [slotOcupado, setSlotOcupado] = useState(false);
//   useEffect(() => {
//     if (!it?.complejoId || !reservaKey) {
//       setSlotOcupado(false);
//       return;
//     }
//     const ref = doc(db, 'complejos', String(it.complejoId), 'reservas', reservaKey);
//     const off = onSnapshot(ref, (snap) => {
//       if (!snap.exists()) { setSlotOcupado(false); return; }
//       const data = snap.data() || {};
//       // Consideramos “ocupado” cuando NO está cancelada
//       setSlotOcupado(String(data?.estado || 'confirmada') !== 'cancelada');
//     });
//     return () => off();
//   }, [it?.complejoId, reservaKey]);

//   // --- WhatsApp templates ---
//   const buildWhatsMsg = (kind = 'confirm', data = it) => {
//     const nombre = data?.createdByName || 'Hola';
//     const complejo = data?.complejoName || 'el complejo';
//     const thefecha = data?.fecha || '—';
//     const hora = normalizeHour(data?.hora) || '—';
//     const tipo = data?.tipo ? `F${data?.tipo}` : '—';
//     const monto = money(data?.monto || data?.breakdown?.totalCancha || 0);

//     if (kind === 'cancel') {
//       return (
//         `${nombre}, tu reserva fue *CANCELADA*. ❌\n\n` +
//         `*${complejo}* — ${tipo}\n` +
//         `Día: ${thefecha}\n` +
//         `Hora: ${hora}\n` +
//         `Importe: ${monto}\n\n` +
//         `Ante cualquier duda, escribinos por acá.`
//       );
//     }
//     // confirm
//     return (
//       `${nombre}, ¡tu reserva fue *CONFIRMADA*! ✅\n\n` +
//       `*${complejo}* — ${tipo}\n` +
//       `Día: ${thefecha}\n` +
//       `Hora: ${hora}\n` +
//       `Importe: ${monto}\n\n` +
//       `¡Gracias por reservar!`
//     );
//   };

//   // Crear reserva y aprobar (con transacción anti-doble)
//   const createReservaAndApprove = async () => {
//     if (!it?.complejoId) throw new Error('Falta complejoId en el check');
//     if (!reservaKey) throw new Error('No se pudo armar la key de la reserva');

//     const reservaData = {
//       key: reservaKey,
//       fecha: it.fecha,
//       tipo: tipoOut, // number o slug string
//       hora: normalizeHour(it.hora),
//       userId: it.userId,
//       estado: 'confirmada',
//       createdAt: serverTimestamp(),
//       createdBy: user?.uid || 'check',
//       channel: 'check',
//       fullName: it.createdByName || null,
//       email: it.createdByEmail || null,
//       phone: it.createdByPhone || null,
//       complejoNombre: it.complejoName || null,
//       address: it.address || null,
//       pago: {
//         status: 'approved',
//         method: 'transfer',
//         amount_total: it?.monto ?? null,
//         commission_pct: it?.breakdown?.comision_pct ?? 8,
//         date_approved: serverTimestamp(),
//       },
//     };

//     // ⚠️ NO mandar price si no hay valor (reglas)
//     const totalCancha = it?.breakdown?.totalCancha;
//     if (typeof totalCancha === 'number' || typeof totalCancha === 'string') {
//       reservaData.price = totalCancha;
//     }

//     const refReserva = doc(db, 'complejos', String(it.complejoId), 'reservas', reservaKey);

//     // Transacción: si existe y no está cancelada -> fallo
//     await runTransaction(db, async (tx) => {
//       const snap = await tx.get(refReserva);
//       if (snap.exists()) {
//         const data = snap.data() || {};
//         const ocupada = String(data?.estado || 'confirmada') !== 'cancelada';
//         if (ocupada) {
//           throw new Error('SIN_DISPONIBILIDAD');
//         }
//       }
//       tx.set(refReserva, reservaData, { merge: true });
//     });

//     await updateDoc(doc(db, 'checks', id), {
//       estado: 'approved',
//       reviewedAt: serverTimestamp(),
//       reviewedBy: user?.uid || 'check',
//     });
//   };

//   const approve = async () => {
//     // Chequeo rápido con el snapshot en vivo (UX), y de todos modos la transacción protege en backend.
//     if (slotOcupado) {
//       Alert.alert(
//         'Sin disponibilidad',
//         'Ya existe una reserva aprobada para este horario y cancha.'
//       );
//       return;
//     }

//     try {
//       await createReservaAndApprove();
//       Alert.alert('Listo', 'Reserva confirmada y solicitud aprobada');
//       navigation.goBack();
//     } catch (e) {
//       if (String(e?.message) === 'SIN_DISPONIBILIDAD') {
//         Alert.alert(
//           'Sin disponibilidad',
//           'Ya existe una reserva aprobada para este horario y cancha.'
//         );
//         return;
//       }
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   const reject = async () => {
//     try {
//       await updateDoc(doc(db, 'checks', id), {
//         estado: 'rejected',
//         reviewedAt: serverTimestamp(),
//         reviewedBy: user?.uid || 'check',
//       });
//       Alert.alert('Listo', 'Solicitud rechazada');
//       navigation.goBack();
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   const remove = async () => {
//     Alert.alert(
//       'Eliminar solicitud',
//       '¿Querés eliminar esta solicitud? Esta acción no se puede deshacer.',
//       [
//         { text: 'Cancelar', style: 'cancel' },
//         {
//           text: 'Eliminar',
//           style: 'destructive',
//           onPress: async () => {
//             try {
//               await deleteDoc(doc(db, 'checks', id));
//               navigation.goBack();
//             } catch (e) {
//               Alert.alert('Error', String(e?.message || e));
//             }
//           },
//         },
//       ]
//     );
//   };

//   // Acciones WhatsApp
//   const sendWappConfirm = () => {
//     const txt = waText?.trim() ? waText : buildWhatsMsg('confirm');
//     openWhatsAppMessage({ phone: it?.createdByPhone, text: txt });
//   };
//   const sendWappCancel = () => {
//     const txt = waText?.trim() ? waText : buildWhatsMsg('cancel');
//     openWhatsAppMessage({ phone: it?.createdByPhone, text: txt });
//   };
//   const resetConfirmTemplate = () => setWaText(buildWhatsMsg('confirm'));
//   const resetCancelTemplate  = () => setWaText(buildWhatsMsg('cancel'));

//   if (!id) {
//     return (
//       <View style={styles.center}>
//         <Text>Sin parámetro de solicitud.</Text>
//         <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.btn, { marginTop: 12 }]}>
//           <Text style={styles.btnTxt}>Volver</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   if (loading) {
//     return (
//       <View style={styles.center}>
//         <ActivityIndicator />
//         <Text style={{ marginTop: 8 }}>Cargando…</Text>
//       </View>
//     );
//   }

//   if (!it) {
//     return (
//       <View style={styles.center}>
//         <Text>No encontrada</Text>
//       </View>
//     );
//   }

//   const estado = String(it?.estado || 'pending');
//   const color = badgeColor(estado);

//   return (
//     <ScrollView
//       style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}
//       contentContainerStyle={{ paddingBottom: 80 }}  // ⬅️ espacio extra al fondo
//     >
//       <View style={[styles.badge, { backgroundColor: color, alignSelf: 'flex-start' , }]}>
//         <Text style={styles.badgeTxt}>
//           {estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}
//         </Text>
//       </View>

//       {/* Aviso visual opcional de disponibilidad */}
//       {slotOcupado && (
//         <View style={[styles.summaryBox, { backgroundColor: '#fff3f3', borderColor: '#f2dede' }]}>
//           <Text style={[styles.summaryTitle, { color: '#a40000' }]}>
//             Atención: este horario ya está sin cupos.
//           </Text>
//         </View>
//       )}

//       <View style={styles.card}>
//         <Text style={styles.h}>Reserva</Text>
//         <Text style={styles.line}>Complejo: {it?.complejoName || '—'}</Text>
//         <Text style={styles.line}>Dirección: {it?.address || '—'}</Text>
//         <Text style={styles.line}>Fecha: {it?.fecha || '—'} · Hora: {normalizeHour(it?.hora) || '—'}</Text>
//         <Text style={styles.line}>
//           Tipo: {typeof tipoOut === 'number' ? `F${tipoOut}` : (tipoOut || '—')}
//         </Text>
//       </View>

//       <View style={styles.card}>
//         <Text style={styles.h}>Importes</Text>
//         <Text style={styles.line}>Total cancha: {money(it?.breakdown?.totalCancha)}</Text>
//         <Text style={styles.line}>
//           {it?.breakdown?.modalidad === 'full'
//             ? 'Total'
//             : `Seña ${it?.breakdown?.deposito_pct || 20}%`}: {money(it?.breakdown?.base)}
//         </Text>
//         <Text style={styles.line}>Comisión {it?.breakdown?.comision_pct || 8}%: {money(it?.breakdown?.comision)}</Text>
//         <Text style={[styles.line, { fontWeight: '900' }]}>A transferir: {money(it?.monto)}</Text>
//       </View>

//       <View style={styles.card}>
//         <Text style={styles.h}>Usuario</Text>
//         <Text style={styles.line}>Nombre: {it?.createdByName || '—'}</Text>
//         <Text style={styles.line}>Email: {it?.createdByEmail || '—'}</Text>
//         <Text style={styles.line}>WhatsApp: {it?.createdByPhone || '—'}</Text>
//         {!!it?.notes && <Text style={styles.line}>Nota: {it?.notes}</Text>}
//       </View>

//       {/* 🟢 Editor de WhatsApp */}
//       <View style={styles.card}>
//         <Text style={styles.h}>Mensaje de WhatsApp</Text>
//         <Text style={[styles.line, { marginBottom: 8 }]}>
//           Editá el mensaje y enviá por WhatsApp:
//         </Text>

//         <TextInput
//           value={waText}
//           onChangeText={setWaText}
//           placeholder="Escribí el mensaje para WhatsApp…"
//           multiline
//           textAlignVertical="top"
//           style={styles.input}
//         />

//         <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
//           <TouchableOpacity onPress={resetConfirmTemplate} style={styles.btnOutline}>
//             <Text style={styles.btnOutlineTxt}>Usar plantilla (Confirmar)</Text>
//           </TouchableOpacity>
//           <TouchableOpacity onPress={resetCancelTemplate} style={styles.btnOutline}>
//             <Text style={styles.btnOutlineTxt}>Usar plantilla (Cancelar)</Text>
//           </TouchableOpacity>
//         </View>

//         <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
//           <TouchableOpacity onPress={sendWappConfirm} style={[styles.btn, { backgroundColor: '#25D366' }]}>
//             <Text style={styles.btnTxt}>WhatsApp (confirmar)</Text>
//           </TouchableOpacity>
//           <TouchableOpacity onPress={sendWappCancel} style={[styles.btn, { backgroundColor: '#b00020' }]}>
//             <Text style={styles.btnTxt}>WhatsApp (cancelar)</Text>
//           </TouchableOpacity>
//         </View>
//       </View>

//       {estado === 'pending' ? (
//         <View style={{ flexDirection: 'row', gap: 20, justifyContent:'space-around' }}>
//           <TouchableOpacity onPress={approve} style={[styles.btn, { backgroundColor: '#0a7', }]}>
//             <Text style={styles.btnTxt}>Aceptar</Text>
//           </TouchableOpacity>
//           <TouchableOpacity onPress={remove} style={[styles.btn, { backgroundColor: '#777' }]}>
//             <Text style={styles.btnTxt}>Eliminar</Text>
//           </TouchableOpacity>
//           <TouchableOpacity onPress={reject} style={[styles.btn, { backgroundColor: '#b00020' }]}>
//             <Text style={styles.btnTxt}>Rechazar</Text>
//           </TouchableOpacity>
//         </View>
//       ) : (
//         <View style={{ flexDirection: 'row', gap: 10 }}>
//           <Text style={{ color: '#183556', marginTop: 8, fontWeight: '700', flex: 1 }}>
//             Esta solicitud ya no está pendiente.
//           </Text>
//           <TouchableOpacity onPress={remove} style={[styles.btn, { backgroundColor: '#777' }]}>
//             <Text style={styles.btnTxt}>Eliminar</Text>
//           </TouchableOpacity>
//         </View>
//       )}
//     </ScrollView>
//   );
// }

// /* =========================
//    NAVEGADOR
//    ========================= */
// export default function CheckNavigator() {
//   return (
//     <Stack.Navigator>
//       <Stack.Screen
//         name="CheckHome"
//         component={CheckHomeScreen}
//         options={{ title: 'Solicitudes (Check)' }}
//       />
//       <Stack.Screen
//         name="CheckDetail"
//         component={CheckDetailScreen}
//         options={{ title: 'Detalle de solicitud' }}
//       />
//     </Stack.Navigator>
//   );
// }

// /* =========================
//    STYLES
//    ========================= */
// const styles = StyleSheet.create({
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },

//   filterRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flexWrap: 'wrap',
//     gap: 6,
//     marginBottom: 10,
//   },
//   chip: {
//     backgroundColor: '#183556',
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 14,
//   },
//   chipActive: {
//     backgroundColor: '#0a7',
//   },
//   chipTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
//   chipTxtActive: { color: '#fff' },

//   // Encabezado de grupo (cuando se muestran "Todas")
//   groupHeader: {
//     paddingVertical: 6,
//     paddingHorizontal: 10,
//     backgroundColor: '#f7faf9',
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#eef3f1',
//     marginBottom: 6,
//   },
//   groupHeaderDate: { fontWeight: '900', color: '#183556' },
//   groupHeaderTotal: { color: '#183556', marginTop: 2 },

//   // Resumen del día (cuando hay fecha seleccionada)
//   summaryBox: {
//     backgroundColor: '#f7faf9',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#eef3f1',
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     marginBottom: 10,
//   },
//   summaryTitle: { color: '#183556', fontWeight: '800' },
//   summaryAmount: { color: '#183556', fontWeight: '900', marginTop: 4 },

//   card: {
//     backgroundColor: '#fff',
//     borderWidth: 1,
//     borderColor: '#eee',
//     borderRadius: 12,
//     padding: 12,
//     marginBottom: 12,
//   },
//   h: { fontSize: 16, fontWeight: '900', marginBottom: 6, color: '#183556' },
//   title: { fontWeight: '900', marginBottom: 4, color: '#183556' },
//   line: { color: '#183556', marginBottom: 4 },
//   badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginTop: 6, alignSelf: 'flex-start' },
//   badgeTxt: { fontWeight: '900', color: '#183556', fontSize: 12 },

//   btn: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#0a7' },
//   btnTxt: { color: '#fff', fontWeight: '900' },

//   // WhatsApp editor
//   input: {
//     minHeight: 110,
//     borderWidth: 1,
//     borderColor: '#e5e5e5',
//     borderRadius: 10,
//     backgroundColor: '#fff',
//     paddingHorizontal: 10,
//     paddingVertical: 10,
//     color: '#183556',
//   },
//   btnOutline: {
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#0a7',
//     backgroundColor: '#fff',
//   },
//   btnOutlineTxt: { color: '#0a7', fontWeight: '900' },
// });

// src/isCheck/CheckNavigator.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getAuth, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where
} from 'firebase/firestore';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthProvider';
import { db } from '../services/firebase';

// 👇 USAR el CheckDetailScreen real (no el embebido)
import CheckDetailScreen from './screens/CheckDetailScreen';

const Stack = createNativeStackNavigator();

const badgeColor = (estado) =>
  estado === 'approved' ? '#A7E6B5'
  : estado === 'rejected' ? '#F4A7A7'
  : '#F5D565';

const money = (n) => {
  const x = Number(n || 0);
  try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
  catch { return `$${x}`; }
};

// --- helpers ---
const todayStr = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};
const addDaysStr = (yyyy_mm_dd, delta) => {
  if (!yyyy_mm_dd) return yyyy_mm_dd;
  const [y, m, d] = yyyy_mm_dd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
};

// Abrir WhatsApp con número y texto (normaliza número)
const openWhatsAppMessage = ({ phone, text }) => {
  if (!phone) {
    Alert.alert('Sin WhatsApp', 'El usuario no tiene un teléfono cargado.');
    return;
  }
  const to = String(phone).replace(/[^\d+]/g, '');
  const encoded = encodeURIComponent(text || '');
  const url = `https://wa.me/${to}?text=${encoded}`;
  Linking.openURL(url).catch(() => {
    Alert.alert('WhatsApp', 'No pudimos abrir WhatsApp en este dispositivo.');
  });
};

// 🔢 comisión por item (8% del total con piso $3000; siempre sobre total)
const commissionFor = (it) => {
  const total = Number(
    (it?.breakdown?.totalCancha ?? it?.price ?? it?.priceNum ?? 0)
  ) || 0;
  const pct = Math.round(total * 0.08);
  return Math.max(pct, 3000);
};

/* =========================
   LISTA PRINCIPAL (isCheck)
   ========================= */
function CheckHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [itemsRaw, setItemsRaw] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [selectedDate, setSelectedDate] = useState(null); // por defecto 'todas'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'

  // Botón "Salir"
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Text
          onPress={async () => {
            try {
              await signOut(getAuth());
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            }
          }}
          style={{ color: '#b00020', fontWeight: '800' }}
        >
          Salir
        </Text>
      ),
    });
  }, [navigation]);

  // 🔄 Escucha en tiempo real
  useEffect(() => {
    if (!user?.uid) return;

    const q = query(
      collection(db, 'checks'),
      where('estado', 'in', ['pending', 'approved', 'rejected']),
      orderBy('createdAt', 'desc'),
      limit(300)
    );

    const unsub = onSnapshot(q, (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItemsRaw(arr);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  // Aplico filtros en memoria
  const items = useMemo(() => {
    return itemsRaw.filter((it) => {
      const fechaOk = selectedDate ? (it?.fecha === selectedDate) : true;
      const estado = String(it?.estado || 'pending');
      const estadoOk = statusFilter === 'all' ? true : estado === statusFilter;
      return fechaOk && estadoOk;
    });
  }, [itemsRaw, selectedDate, statusFilter]);

  // 🧮 Resumen del día (suma comisión de APROBADAS del día seleccionado)
  const dayApprovedCommission = useMemo(() => {
    if (!selectedDate) return 0;
    const arr = itemsRaw.filter(
      (x) => x?.fecha === selectedDate && String(x?.estado) === 'approved'
    );
    return arr.reduce((acc, it) => acc + commissionFor(it), 0);
  }, [itemsRaw, selectedDate]);

  // 📚 Lista agrupada por fecha si se muestran "Todas"
  const listData = useMemo(() => {
    if (selectedDate) return items;

    // Agrupar por fecha
    const by = {};
    for (const it of items) {
      const f = it?.fecha || '—';
      if (!by[f]) by[f] = [];
      by[f].push(it);
    }
    const fechas = Object.keys(by).sort((a, b) => b.localeCompare(a)); // desc

    const out = [];
    for (const f of fechas) {
      const approvedSum = by[f]
        .filter((x) => String(x?.estado) === 'approved')
        .reduce((acc, x) => acc + commissionFor(x), 0);
      out.push({ _header: true, id: `h-${f}`, fecha: f, total: approvedSum });
      out.push(...by[f]);
    }
    return out;
  }, [items, selectedDate]);

  const confirmDelete = async (id) => {
    Alert.alert(
      'Eliminar solicitud',
      '¿Querés eliminar esta solicitud? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'checks', id));
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => {
    // Encabezado de grupo (solo cuando se muestran "Todas")
    if (item?._header) {
      const [y, m, d] = String(item.fecha || '').split('-');
      const fechaBonita = d && m && y ? `${d}/${m}/${y}` : (item.fecha || '—');
      return (
        <View style={styles.groupHeader}>
          <Text style={styles.groupHeaderDate}>{fechaBonita}</Text>
          <Text style={styles.groupHeaderTotal}>
            Comisión (aprobadas): <Text style={{ fontWeight: '900' }}>{money(item.total)}</Text>
          </Text>
        </View>
      );
    }

    const estado = String(item?.estado || 'pending');
    return (
      <Pressable
        onPress={() => navigation.navigate('CheckDetail', { id: item.id })}
        style={[styles.card, { borderLeftWidth: 6, borderLeftColor: badgeColor(estado) }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item?.complejoName || 'Complejo'}</Text>
            <Text style={[styles.title, { fontSize: 14, color: '#183556' }]}>
              {item?.fecha ? item.fecha.split('-').reverse().join('/') : ''} — {item?.hora}hs
            </Text>
          </View>

          {/* Botón eliminar */}
          <Text
            onPress={() => confirmDelete(item.id)}
            style={{ paddingHorizontal: 6, fontWeight: '900', color: '#b00020', fontSize: 20 }}
          >
            ×
          </Text>
        </View>

        <Text style={styles.line}>Usuario: {item?.createdByName || '—'}</Text>
        <Text style={styles.line}>WhatsApp: {item?.createdByPhone || '—'}</Text>
        <Text style={styles.line}>A transferir: {money(item?.monto)}</Text>
        <View style={[styles.badge, { backgroundColor: badgeColor(estado) }]}>
          <Text style={styles.badgeTxt}>
            {estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  // Filtros
  const FiltroFecha = () => {
    const isToday = selectedDate === todayStr();
    const isAll = !selectedDate;

    return (
      <View style={styles.filterRow}>
        <TouchableOpacity
          onPress={() => setSelectedDate(addDaysStr(selectedDate || todayStr(), -1))}
          style={[styles.chip, { paddingHorizontal: 10 }]}
        >
          <Text style={styles.chipTxt}>{'‹'}</Text>
        </TouchableOpacity>

        <View style={[styles.chip, { backgroundColor: '#f2f2f2' }]}>
          <Text style={[styles.chipTxt, { color: '#183556' }]}>
            {selectedDate || 'Todas las fechas'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setSelectedDate(addDaysStr(selectedDate || todayStr(), +1))}
          style={[styles.chip, { paddingHorizontal: 10 }]}
        >
          <Text style={styles.chipTxt}>{'›'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSelectedDate(todayStr())}
          style={[styles.chip, { marginLeft: 6 }, isToday && styles.chipActive]}
        >
          <Text style={[styles.chipTxt, isToday && styles.chipTxtActive]}>Hoy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSelectedDate(null)}
          style={[styles.chip, { marginLeft: 6 }, isAll && styles.chipActive]}
        >
          <Text style={[styles.chipTxt, isAll && styles.chipTxtActive]}>Todas</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const FiltroEstado = () => (
    <View style={styles.filterRow}>
      {['all', 'pending', 'approved', 'rejected'].map((k) => {
        const label = k === 'all' ? 'Todas'
          : k === 'pending' ? 'Pendientes'
          : k === 'approved' ? 'Aprobadas'
          : 'Canceladas';
        const active = statusFilter === k;
        return (
          <TouchableOpacity
            key={k}
            onPress={() => setStatusFilter(k)}
            style={[styles.chip, active && { backgroundColor: '#0a7' }]}
          >
            <Text style={[styles.chipTxt, active && { color: '#fff' }]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
      <FiltroFecha />
      <FiltroEstado />

      <FlatList
        data={listData}
        keyExtractor={(it) => it?.id || Math.random().toString(36).slice(2)}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={<Text>No hay solicitudes.</Text>}
      />
    </View>
  );
}

/* =========================
   NAVEGADOR
   ========================= */
export default function CheckNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="CheckHome"
        component={CheckHomeScreen}
        options={{ title: 'Solicitudes (Check)' }}
      />
      <Stack.Screen
        name="CheckDetail"
        component={CheckDetailScreen}  // 👈 ahora usa el de screens
        options={{ title: 'Detalle de solicitud' }}
      />
    </Stack.Navigator>
  );
}

/* =========================
   STYLES
   ========================= */
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },

  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: '#183556',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  chipActive: {
    backgroundColor: '#0a7',
  },
  chipTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  chipTxtActive: { color: '#fff' },

  groupHeader: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#f7faf9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eef3f1',
    marginBottom: 6,
  },
  groupHeaderDate: { fontWeight: '900', color: '#183556' },
  groupHeaderTotal: { color: '#183556', marginTop: 2 },

  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  title: { fontWeight: '900', marginBottom: 4, color: '#183556' },
  line: { color: '#183556', marginBottom: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginTop: 6, alignSelf: 'flex-start' },
  badgeTxt: { fontWeight: '900', color: '#183556', fontSize: 12 },
});
