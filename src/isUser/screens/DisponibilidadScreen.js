// // src/isUser/screens/DisponibilidadScreen.js
// import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
// import {
//   View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Linking, Platform,
// } from 'react-native';
// import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
// import { fetchComplejosActivos } from '../../services/complejos';
// import { contarReservas } from '../../services/reservas';

// import { db, auth } from '../../services/firebase';
// import { doc, getDoc } from 'firebase/firestore';

// import * as Location from 'expo-location';

// const TIPO_OPCIONES = [5, 6, 7, 11];
// const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
// const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

// const pad2 = (n) => String(n).padStart(2, '0');

// const todayStr = () => {
//   const d = new Date();
//   return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
// };

// const parseYmd = (ymd) => {
//   const [y, m, d] = (ymd || todayStr()).split('-').map(Number);
//   return new Date(y, (m||1)-1, d||1);
// };

// const ymdLocal = (date) =>
//   `${date.getFullYear()}-${pad2(date.getMonth()+1)}-${pad2(date.getDate())}`;

// function getNextDays(n = 14) {
//   const arr = [];
//   const base = new Date();
//   for (let i = 0; i < n; i++) {
//     const d = new Date(base);
//     d.setDate(d.getDate() + i);
//     arr.push({
//       key: ymdLocal(d),
//       date: d,
//       dayName: DAYS_ES[d.getDay()],
//       dayNum: d.getDate(),
//       monthName: MONTHS_ES[d.getMonth()],
//       isToday: i === 0,
//     });
//   }
//   return arr;
// }

// const uniqSorted = (arr) =>
//   Array.from(new Set(arr)).sort((a, b) => {
//     const [ha, ma = 0] = a.split(':').map(Number);
//     const [hb, mb = 0] = b.split(':').map(Number);
//     return ha === hb ? ma - mb : ha - hb;
//   });

// /* -------------------- precio -------------------- */
// function parseNumberLoose(v) {
//   if (typeof v === 'number' && Number.isFinite(v)) return v;
//   if (typeof v === 'string') {
//     const cleaned = v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
//     const num = Number(cleaned);
//     if (Number.isFinite(num)) return num;
//   }
//   return null;
// }
// function pickPriceForTipo(complejo, tipo) {
//   const map = complejo?.priceByType || null;
//   if (map && (String(tipo) in map || tipo in map)) {
//     const val = map[String(tipo)] ?? map[tipo];
//     const n = parseNumberLoose(val);
//     if (n !== null) return n;
//   }
//   const n2 = parseNumberLoose(complejo?.price);
//   if (n2 !== null) return n2;
//   return null;
// }
// function formatArs(n) {
//   try { return '$' + Number(n).toLocaleString('es-AR'); } catch { return `$${n}`; }
// }
// /* ------------------------------------------------ */

// /* -------------------- distancia -------------------- */
// const haversineKm = (a, b) => {
//   if (!a || !b || typeof a.lat !== 'number' || typeof a.lng !== 'number' ||
//       typeof b.lat !== 'number' || typeof b.lng !== 'number') return Infinity;
//   const R = 6371;
//   const dLat = ((b.lat - a.lat) * Math.PI) / 180;
//   const dLng = ((b.lng - a.lng) * Math.PI) / 180;
//   const sa = Math.sin(dLat/2)**2 +
//     Math.cos((a.lat*Math.PI)/180) * Math.cos((b.lat*Math.PI)/180) *
//     Math.sin(dLng/2)**2;
//   return 2 * R * Math.atan2(Math.sqrt(sa), Math.sqrt(1 - sa));
// };

// // Acepta GeoPoint en data.direccion o data.direccionGeo
// const getCoordsFromDoc = (d) => {
//   const gp = d?.direccion ?? d?.direccionGeo;
//   const lat1 = gp?.latitude ?? gp?._lat;
//   const lng1 = gp?.longitude ?? gp?._long;
//   if (typeof lat1 === 'number' && typeof lng1 === 'number') return { lat: lat1, lng: lng1 };
//   const x = d?.coordenadas || d?.coords || d?.location;
//   if (x) {
//     const lat2 = Number(x.lat ?? x.latitude);
//     const lng2 = Number(x.lng ?? x.longitude);
//     if (Number.isFinite(lat2) && Number.isFinite(lng2)) return { lat: lat2, lng: lng2 };
//   }
//   return null;
// };
// /* ---------------------------------------------------- */

// function DayItem({ item, selected, onPress }) {
//   return (
//     <TouchableOpacity
//       onPress={() => onPress(item)}
//       style={[styles.dayCard, selected && styles.dayCardActive]}
//       activeOpacity={0.9}
//     >
//       <Text style={[styles.dayMonth, selected && styles.dayMonthActive]}>{item.dayName}</Text>
//       <Text style={[styles.dayNumber, selected && styles.dayNumberActive]}>
//         {String(item.dayNum).padStart(2, '0')}
//       </Text>
//       {item.isToday && !selected && <Text style={styles.hoyPill}>Hoy</Text>}
//     </TouchableOpacity>
//   );
// }

// export default function DisponibilidadScreen() {
//   const navigation = useNavigation();
//   const route = useRoute();

//   const coordsParam = route?.params?.coords;
//   const [userCoords, setUserCoords] = useState(
//     coordsParam && typeof coordsParam.lat === 'number' && typeof coordsParam.lng === 'number'
//       ? coordsParam
//       : null
//   );
//   const [gpsTried, setGpsTried] = useState(false);
//   const [gpsBusy, setGpsBusy] = useState(false);
//   const [gpsMsg, setGpsMsg]   = useState('');

//   const [tipo, setTipo]   = useState(null);
//   const [fecha, setFecha] = useState(todayStr());
//   const [hora, setHora]   = useState('');
//   const [loading, setLoading] = useState(false);
//   const [err, setErr] = useState(null);

//   const [complejos, setComplejos] = useState([]);
//   const [horasOpciones, setHorasOpciones] = useState([]);
//   const [resultados, setResultados] = useState([]);

//   const [daysCollapsed, setDaysCollapsed] = useState(false);

//   const diasMemo = useMemo(() => getNextDays(14), []);
//   const daysRef = useRef(null);

//   // ===== Helpers geolocalización =====
//   const askLocationOnce = useCallback(async () => {
//     try {
//       setGpsBusy(true);
//       setGpsMsg('');

//       const last = await Location.getLastKnownPositionAsync();
//       if (last?.coords && !userCoords) {
//         setUserCoords({ lat: last.coords.latitude, lng: last.coords.longitude });
//       }

//       const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
//       if (status !== 'granted') {
//         setGpsMsg('Activá la ubicación para ordenar por cercanía.');
//         if (!canAskAgain) {
//           Linking.openSettings?.();
//         }
//         return;
//       }

//       const pos = await Location.getCurrentPositionAsync({
//         accuracy: Location.Accuracy.Balanced,
//         mayShowUserSettingsDialog: false,
//       });
//       const lat = pos?.coords?.latitude;
//       const lng = pos?.coords?.longitude;
//       if (typeof lat === 'number' && typeof lng === 'number') {
//         setUserCoords({ lat, lng });
//         setGpsMsg('');
//       } else {
//         setGpsMsg('No pudimos obtener tu ubicación.');
//       }
//     } catch {
//       setGpsMsg('No pudimos obtener tu ubicación.');
//     } finally {
//       setGpsBusy(false);
//       setGpsTried(true);
//     }
//   }, [userCoords]);

//   // 1) Fallback: perfil
//   useEffect(() => {
//     let cancelled = false;
//     if (userCoords) return;
//     const uid = auth.currentUser?.uid;
//     if (!uid) return;
//     (async () => {
//       try {
//         const snap = await getDoc(doc(db, 'users', uid));
//         if (cancelled) return;
//         if (snap.exists()) {
//           const data = snap.data() || {};
//           const fromUser =
//             getCoordsFromDoc(data) ||
//             (data?.coords && typeof data.coords.lat === 'number' && typeof data.coords.lng === 'number'
//               ? { lat: data.coords.lat, lng: data.coords.lng }
//               : null);
//           if (fromUser) setUserCoords(fromUser);
//         }
//       } catch {}
//     })();
//     return () => { cancelled = true; };
//   }, [userCoords]);

//   // 2) Al entrar a la pantalla, si no hay coords, intentamos pedirlas
//   useFocusEffect(
//     useCallback(() => {
//       if (!userCoords && !gpsTried) {
//         askLocationOnce();
//       }
//     }, [userCoords, gpsTried, askLocationOnce])
//   );

//   // 3) Traer complejos
//   useEffect(() => {
//     (async () => {
//       const rows = await fetchComplejosActivos();
//       const enriched = rows.map((c) => ({ ...c, _coords: getCoordsFromDoc(c) }));
//       setComplejos(enriched);
//     })();
//   }, []);

//   // Horarios por tipo
//   useEffect(() => {
//     if (!tipo) { setHorasOpciones([]); setHora(''); return; }
//     const all = [];
//     for (const c of complejos) {
//       const hb = c?.horariosBase?.[String(tipo)];
//       if (Array.isArray(hb)) all.push(...hb);
//     }
//     const fallback = all.length === 0
//       ? ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00']
//       : all;
//     const ordered = uniqSorted(fallback);
//     setHorasOpciones(ordered);
//     if (hora && !ordered.includes(hora)) setHora('');
//   }, [tipo, complejos]);

//   const puedeBuscar = useMemo(() => !!tipo && !!fecha && !!hora, [tipo, fecha, hora]);

//   // Buscar + ordenar
//   useEffect(() => {
//     let cancelled = false;
//     async function run() {
//       if (!puedeBuscar) { setResultados([]); setErr(null); setLoading(false); return; }
//       try {
//         setErr(null); setLoading(true);
//         const candidatos = complejos.filter((c) => Array.isArray(c.tipos) && c.tipos.includes(tipo));
//         const checks = await Promise.all(
//           candidatos.map(async (c) => {
//             const totalTipo = (c.canchas && typeof c.canchas[tipo] === 'number')
//               ? c.canchas[tipo]
//               : (c.tipos.includes(tipo) ? 1 : 0);
//             const count = await contarReservas({ complejoId: c.id, fecha, tipo, hora });
//             const disponibles = Math.max(totalTipo - count, 0);

//             const priceNum = pickPriceForTipo(c, tipo);
//             const priceLabel = priceNum != null ? formatArs(priceNum) : '';

//             const distKm = (userCoords && c._coords) ? haversineKm(userCoords, c._coords) : Infinity;

//             return {
//               id: c.id,
//               name: c.name || 'Sin nombre',
//               address: c.address || '—',
//               phone: c.phone || '',
//               photoUrl: c.photoUrl || '',
//               priceNum,
//               priceLabel,
//               disponibles,
//               totalTipo,
//               _distKm: distKm,
//             };
//           })
//         );

//         const cmpDisponiblesFirst = (a, b) => {
//           const aOk = a.disponibles > 0;
//           const bOk = b.disponibles > 0;
//           if (aOk !== bOk) return aOk ? -1 : 1;
//           return 0;
//         };

//         const hasFinite = checks.some(x => Number.isFinite(x._distKm));
//         const sorted = hasFinite
//           ? checks.sort((a, b) => {
//               const first = cmpDisponiblesFirst(a, b);
//               if (first !== 0) return first;
//               if (a._distKm !== b._distKm) return a._distKm - b._distKm;
//               return b.disponibles - a.disponibles;
//             })
//           : checks.sort((a, b) => {
//               const first = cmpDisponiblesFirst(a, b);
//               if (first !== 0) return first;
//               return b.disponibles - a.disponibles;
//             });

//         if (!cancelled) setResultados(sorted);
//       } catch (e) {
//         if (!cancelled) setErr(e);
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     }
//     run();
//     return () => { cancelled = true; };
//   }, [puedeBuscar, tipo, fecha, hora, complejos, userCoords]);

//   const monthLabel = MONTHS_ES[parseYmd(fecha).getMonth()];

//   const onSelectDay = (day) => {
//     if (day.key === fecha) setDaysCollapsed((p) => !p);
//     else { setFecha(day.key); setDaysCollapsed(true); }
//   };

//   const Header = () => (
//     <View>
//       <Text style={styles.title}>Buscar disponibilidad</Text>
//       {/* Banner ubicación */}
//       {!userCoords && (
//         <View style={styles.gpsBanner}>
//           <Text style={styles.gpsText}>
//             Activá tu ubicación para ver primero los complejos más cercanos.
//           </Text>
//           <TouchableOpacity
//             onPress={askLocationOnce}
//             style={[styles.chip, styles.chipActive, { alignSelf: 'flex-start', marginTop: 6, opacity: gpsBusy ? 0.6 : 1 }]}
//             disabled={gpsBusy}
//           >
//             <Text style={[styles.chipText, styles.chipTextActive]}>
//               {gpsBusy ? 'Obteniendo ubicación…' : 'Usar mi ubicación'}
//             </Text>
//           </TouchableOpacity>
//           {!!gpsMsg && <Text style={styles.gpsHint}>{gpsMsg}</Text>}
//           {Platform.OS !== 'web' && (
//             <TouchableOpacity onPress={() => Linking.openSettings?.()} style={{ marginTop: 4 }}>
//               <Text style={{ color: '#1877F2', fontWeight: '700' }}>Abrir ajustes de ubicación</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       )}

//       <Text style={styles.label}>Tipo de cancha</Text>
//       <View style={styles.row}>
//         {TIPO_OPCIONES.map((t) => {
//           const active = tipo === t;
//           return (
//             <TouchableOpacity
//               key={t}
//               onPress={() => setTipo((prev) => (prev === t ? null : t))}
//               style={[styles.chip, active && styles.chipActive]}
//             >
//               <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
//             </TouchableOpacity>
//           );
//         })}
//       </View>

//       <Text style={[styles.label, { marginTop: 6 }]}>{`Fecha — ${monthLabel}`}</Text>
//       <View style={styles.dayStripSlot}>
//         {daysCollapsed ? (
//           <TouchableOpacity
//             onPress={() => setDaysCollapsed(false)}
//             activeOpacity={0.9}
//             style={[styles.dayCard, styles.dayCardActive]}
//           >
//             <Text style={[styles.dayMonth, styles.dayMonthActive]}>
//               {DAYS_ES[parseYmd(fecha).getDay()]}
//             </Text>
//             <Text style={[styles.dayNumber, styles.dayNumberActive]}>
//               {String(parseYmd(fecha).getDate()).padStart(2, '0')}
//             </Text>
//           </TouchableOpacity>
//         ) : (
//           <FlatList
//             ref={daysRef}
//             horizontal
//             data={diasMemo}
//             keyExtractor={(it) => it.key}
//             renderItem={({ item }) => (
//               <DayItem item={item} selected={fecha === item.key} onPress={onSelectDay} />
//             )}
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
//           />
//         )}
//       </View>

//       <Text style={[styles.label, { marginTop: 12 }]}>Hora</Text>
//       <View style={[styles.row, { flexWrap: 'wrap' }]}>
//         {horasOpciones.map((h) => {
//           const active = hora === h;
//           return (
//             <TouchableOpacity
//               key={h}
//               onPress={() => setHora((prev) => (prev === h ? '' : h))}
//               style={[styles.chip, active && styles.chipActive, { marginBottom: 8 }]}
//             >
//               <Text style={[styles.chipText, active && styles.chipTextActive]}>{h}</Text>
//             </TouchableOpacity>
//           );
//         })}
//         {horasOpciones.length === 0 && (
//           <Text style={{ color: '#666' }}>Elegí un tipo para ver los horarios.</Text>
//         )}
//       </View>

//       {loading && (
//         <View style={styles.centerMsg}>
//           <ActivityIndicator />
//           <Text style={{ marginTop: 6, color: '#666' }}>Buscando…</Text>
//         </View>
//       )}
//       {!!err && (
//         <View style={styles.centerMsg}>
//           <Text style={{ color: '#B00020', textAlign: 'center' }}>
//             {String(err?.message || err)}
//           </Text>
//         </View>
//       )}
//       {!loading && resultados.length === 0 && !!tipo && !!fecha && !!hora && (
//         <View style={styles.centerMsg}>
//           <Text style={{ color: '#666', textAlign: 'center' }}>Sin resultados para tu búsqueda.</Text>
//         </View>
//       )}
//       {!(!!tipo && !!fecha && !!hora) && (
//         <View style={styles.centerMsg}>
//           <Text style={{ color: '#666', textAlign: 'center' }}>
//             Completá tipo, fecha y hora para ver disponibilidad.
//           </Text>
//         </View>
//       )}
//     </View>
//   );

//   const renderItem = ({ item }) => {
//     const disponible = item.disponibles > 0;
//     const priceLabel = item.priceLabel || '';
//     return (
//       <View style={styles.card}>
//         <View style={styles.rowTop}>
//           <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
//           {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
//         </View>
//         <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
//         <View style={{ height: 8 }} />
//         <Text style={[styles.badge, disponible ? styles.badgeOk : styles.badgeNo]}>
//           {disponible
//             ? `Cancha de ${tipo} disponible a las ${hora} hs`
//             : `Sin disponibilidad de ${tipo} a las ${hora} hs`}
//         </Text>
//         {disponible && (
//           <TouchableOpacity
//             onPress={() => navigation.navigate('Checkout', {
//               complejoId: item.id,
//               name: item.name,
//               address: item.address,
//               fecha,
//               hora,
//               tipo,
//               price: priceLabel,
//               priceNum: item.priceNum ?? null,
//             })}
//             style={styles.reserveBtn}
//             activeOpacity={0.9}
//           >
//             <Text style={styles.reserveBtnText}>Reservar</Text>
//           </TouchableOpacity>
//         )}
//       </View>
//     );
//   };

//   return (
//     <FlatList
//       data={resultados}
//       keyExtractor={(it) => it.id}
//       renderItem={renderItem}
//       ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//       ListHeaderComponent={<Header />}
//       contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
//       showsVerticalScrollIndicator
//     />
//   );
// }

// const styles = StyleSheet.create({
//   title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
//   label: { fontWeight: '600', marginBottom: 8 },
//   row: { flexDirection: 'row', gap: 8, marginBottom: 12 },

//   chip: {
//     paddingHorizontal: 12, paddingVertical: 8,
//     borderRadius: 14, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff',
//   },
//   chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
//   chipText: { fontWeight: '700', color: '#333' },
//   chipTextActive: { color: '#fff' },

//   dayCard: {
//     width: 70, height: 80, borderRadius: 12, borderWidth: 1, borderColor: '#ddd',
//     backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
//   },
//   dayCardActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
//   dayMonth: { fontSize: 13, color: '#333', marginBottom: 4 },
//   dayMonthActive: { color: '#fff' },
//   dayNumber: { fontSize: 20, fontWeight: '800', color: '#333' },
//   dayNumberActive: { color: '#fff' },
//   hoyPill: { position: 'absolute', bottom: 4, fontSize: 10, color: '#0a7', fontWeight: '700' },

//   dayStripSlot: { minHeight: 96, justifyContent: 'center' },

//   centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 10 },

//   card: {
//     backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#eee',
//   },
//   rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
//   name: { flex: 1, fontWeight: '800', marginBottom: 4 },
//   price: { fontWeight: '800', color: '#0a7' },
//   addr: { color: '#555' },

//   badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontWeight: '700' },
//   badgeOk: { backgroundColor: '#eefaf5', color: '#0a7' },
//   badgeNo: { backgroundColor: '#fde7e7', color: '#b00020' },

//   reserveBtn: {
//     marginTop: 10, backgroundColor: '#0a7', paddingVertical: 10, borderRadius: 10, alignItems: 'center',
//   },
//   reserveBtnText: { color: '#fff', fontWeight: '800' },

//   gpsBanner: {
//     backgroundColor: '#F3FAF7',
//     borderWidth: 1, borderColor: '#D7F0E3',
//     padding: 10, borderRadius: 10, marginBottom: 10,
//   },
//   gpsText: { color: '#0a7', fontWeight: '700' },
//   gpsHint: { color: '#666', marginTop: 4 },
// });



// src/isUser/screens/DisponibilidadScreen.js
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Linking, Platform,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { fetchComplejosActivos } from '../../services/complejos';
import { contarReservas } from '../../services/reservas';

import { db, auth } from '../../services/firebase';
import { doc, getDoc } from 'firebase/firestore';

import * as Location from 'expo-location';

const TIPO_OPCIONES = [5, 6, 7, 11];
const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

const pad2 = (n) => String(n).padStart(2, '0');

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
};

const parseYmd = (ymd) => {
  const [y, m, d] = (ymd || todayStr()).split('-').map(Number);
  return new Date(y, (m||1)-1, d||1);
};

const ymdLocal = (date) =>
  `${date.getFullYear()}-${pad2(date.getMonth()+1)}-${pad2(date.getDate())}`;

function getNextDays(n = 14) {
  const arr = [];
  const base = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    arr.push({
      key: ymdLocal(d),
      date: d,
      dayName: DAYS_ES[d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS_ES[d.getMonth()],
      isToday: i === 0,
    });
  }
  return arr;
}

const uniqSorted = (arr) =>
  Array.from(new Set(arr)).sort((a, b) => {
    const [ha, ma = 0] = a.split(':').map(Number);
    const [hb, mb = 0] = b.split(':').map(Number);
    return ha === hb ? ma - mb : ha - hb;
  });

/* -------------------- precio -------------------- */
function parseNumberLoose(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
    const num = Number(cleaned);
    if (Number.isFinite(num)) return num;
  }
  return null;
}
function pickPriceForTipo(complejo, tipo) {
  const map = complejo?.priceByType || null;
  if (map && (String(tipo) in map || tipo in map)) {
    const val = map[String(tipo)] ?? map[tipo];
    const n = parseNumberLoose(val);
    if (n !== null) return n;
  }
  const n2 = parseNumberLoose(complejo?.price);
  if (n2 !== null) return n2;
  return null;
}
function formatArs(n) {
  try { return '$' + Number(n).toLocaleString('es-AR'); } catch { return `$${n}`; }
}
/* ------------------------------------------------ */

/* -------------------- distancia -------------------- */
const haversineKm = (a, b) => {
  if (!a || !b || typeof a.lat !== 'number' || typeof a.lng !== 'number' ||
      typeof b.lat !== 'number' || typeof b.lng !== 'number') return Infinity;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sa = Math.sin(dLat/2)**2 +
    Math.cos((a.lat*Math.PI)/180) * Math.cos((b.lat*Math.PI)/180) *
    Math.sin(dLng/2)**2;
  return 2 * R * Math.atan2(Math.sqrt(sa), Math.sqrt(1 - sa));
};

// Acepta GeoPoint en data.direccion o data.direccionGeo
const getCoordsFromDoc = (d) => {
  const gp = d?.direccion ?? d?.direccionGeo;
  const lat1 = gp?.latitude ?? gp?._lat;
  const lng1 = gp?.longitude ?? gp?._long;
  if (typeof lat1 === 'number' && typeof lng1 === 'number') return { lat: lat1, lng: lng1 };
  const x = d?.coordenadas || d?.coords || d?.location;
  if (x) {
    const lat2 = Number(x.lat ?? x.latitude);
    const lng2 = Number(x.lng ?? x.longitude);
    if (Number.isFinite(lat2) && Number.isFinite(lng2)) return { lat: lat2, lng: lng2 };
  }
  return null;
};
/* ---------------------------------------------------- */

function DayItem({ item, selected, onPress }) {
  return (
    <TouchableOpacity
      onPress={() => onPress(item)}
      style={[styles.dayCard, selected && styles.dayCardActive]}
      activeOpacity={0.9}
    >
      <Text style={[styles.dayMonth, selected && styles.dayMonthActive]}>{item.dayName}</Text>
      <Text style={[styles.dayNumber, selected && styles.dayNumberActive]}>
        {String(item.dayNum).padStart(2, '0')}
      </Text>
      {item.isToday && !selected && <Text style={styles.hoyPill}>Hoy</Text>}
    </TouchableOpacity>
  );
}

export default function DisponibilidadScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  // 👉 si llega, bloqueamos la pantalla a ese complejo
  const fixedComplexId = route?.params?.fixedComplexId || null;

  const coordsParam = route?.params?.coords;
  const [userCoords, setUserCoords] = useState(
    coordsParam && typeof coordsParam.lat === 'number' && typeof coordsParam.lng === 'number'
      ? coordsParam
      : null
  );
  const [gpsTried, setGpsTried] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsMsg, setGpsMsg]   = useState('');

  const [tipo, setTipo]   = useState(null);
  const [fecha, setFecha] = useState(todayStr());
  const [hora, setHora]   = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const [complejos, setComplejos] = useState([]);
  const [horasOpciones, setHorasOpciones] = useState([]);
  const [resultados, setResultados] = useState([]);

  const [daysCollapsed, setDaysCollapsed] = useState(false);

  const diasMemo = useMemo(() => getNextDays(14), []);
  const daysRef = useRef(null);

  // ===== Helpers geolocalización =====
  const askLocationOnce = useCallback(async () => {
    try {
      setGpsBusy(true);
      setGpsMsg('');

      const last = await Location.getLastKnownPositionAsync();
      if (last?.coords && !userCoords) {
        setUserCoords({ lat: last.coords.latitude, lng: last.coords.longitude });
      }

      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsMsg('Activá la ubicación para ordenar por cercanía.');
        if (!canAskAgain) {
          Linking.openSettings?.();
        }
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        mayShowUserSettingsDialog: false,
      });
      const lat = pos?.coords?.latitude;
      const lng = pos?.coords?.longitude;
      if (typeof lat === 'number' && typeof lng === 'number') {
        setUserCoords({ lat, lng });
        setGpsMsg('');
      } else {
        setGpsMsg('No pudimos obtener tu ubicación.');
      }
    } catch {
      setGpsMsg('No pudimos obtener tu ubicación.');
    } finally {
      setGpsBusy(false);
      setGpsTried(true);
    }
  }, [userCoords]);

  // 1) Fallback: perfil
  useEffect(() => {
    let cancelled = false;
    if (userCoords) return;
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() || {};
          const fromUser =
            getCoordsFromDoc(data) ||
            (data?.coords && typeof data.coords.lat === 'number' && typeof data.coords.lng === 'number'
              ? { lat: data.coords.lat, lng: data.coords.lng }
              : null);
          if (fromUser) setUserCoords(fromUser);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [userCoords]);

  // 2) Al entrar a la pantalla, si no hay coords, intentamos pedirlas
  useFocusEffect(
    useCallback(() => {
      if (!userCoords && !gpsTried) {
        askLocationOnce();
      }
    }, [userCoords, gpsTried, askLocationOnce])
  );

  // 3) Traer complejos
  useEffect(() => {
    (async () => {
      const rows = await fetchComplejosActivos();
      const enriched = rows.map((c) => ({ ...c, _coords: getCoordsFromDoc(c) }));
      setComplejos(enriched);
    })();
  }, []);

  // Horarios por tipo
  useEffect(() => {
    if (!tipo) { setHorasOpciones([]); setHora(''); return; }
    const all = [];
    // si hay complejo fijo, tomamos horarios de ese, sino de todos (como antes)
    const pool = fixedComplexId ? complejos.filter(c => c.id === fixedComplexId) : complejos;
    for (const c of pool) {
      const hb = c?.horariosBase?.[String(tipo)];
      if (Array.isArray(hb)) all.push(...hb);
    }
    const fallback = all.length === 0
      ? ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00']
      : all;
    const ordered = uniqSorted(fallback);
    setHorasOpciones(ordered);
    if (hora && !ordered.includes(hora)) setHora('');
  }, [tipo, complejos, fixedComplexId]);

  const puedeBuscar = useMemo(() => !!tipo && !!fecha && !!hora, [tipo, fecha, hora]);

  // Buscar + ordenar (disponibles primero, luego cercanía si hay coords)
  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!puedeBuscar) { setResultados([]); setErr(null); setLoading(false); return; }
      try {
        setErr(null); setLoading(true);
        let candidatos = complejos.filter((c) => Array.isArray(c.tipos) && c.tipos.includes(tipo));
        if (fixedComplexId) {
          // 👉 modo "un solo complejo"
          candidatos = candidatos.filter(c => c.id === fixedComplexId);
        }
        const checks = await Promise.all(
          candidatos.map(async (c) => {
            const totalTipo = (c.canchas && typeof c.canchas[tipo] === 'number')
              ? c.canchas[tipo]
              : (c.tipos.includes(tipo) ? 1 : 0);
            const count = await contarReservas({ complejoId: c.id, fecha, tipo, hora });
            const disponibles = Math.max(totalTipo - count, 0);

            const priceNum = pickPriceForTipo(c, tipo);
            const priceLabel = priceNum != null ? formatArs(priceNum) : '';

            const distKm = (userCoords && c._coords) ? haversineKm(userCoords, c._coords) : Infinity;

            return {
              id: c.id,
              name: c.name || 'Sin nombre',
              address: c.address || '—',
              phone: c.phone || '',
              photoUrl: c.photoUrl || '',
              priceNum,
              priceLabel,
              disponibles,
              totalTipo,
              _distKm: distKm,
            };
          })
        );

        const cmpDisponiblesFirst = (a, b) => {
          const aOk = a.disponibles > 0;
          const bOk = b.disponibles > 0;
          if (aOk !== bOk) return aOk ? -1 : 1;
          return 0;
        };

        const hasFinite = checks.some(x => Number.isFinite(x._distKm));
        const sorted = hasFinite
          ? checks.sort((a, b) => {
              const first = cmpDisponiblesFirst(a, b);
              if (first !== 0) return first;
              if (a._distKm !== b._distKm) return a._distKm - b._distKm;
              return b.disponibles - a.disponibles;
            })
          : checks.sort((a, b) => {
              const first = cmpDisponiblesFirst(a, b);
              if (first !== 0) return first;
              return b.disponibles - a.disponibles;
            });

        if (!cancelled) setResultados(sorted);
      } catch (e) {
        if (!cancelled) setErr(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [puedeBuscar, tipo, fecha, hora, complejos, userCoords, fixedComplexId]);

  const monthLabel = MONTHS_ES[parseYmd(fecha).getMonth()];

  const onSelectDay = (day) => {
    if (day.key === fecha) setDaysCollapsed((p) => !p);
    else { setFecha(day.key); setDaysCollapsed(true); }
  };

  const Header = () => (
    <View>
      <Text style={styles.title}>
        {fixedComplexId ? 'Disponibilidad en este complejo' : 'Buscar disponibilidad'}
      </Text>

      {/* Banner mínimo para activar ubicación (solo si no tenemos coords y no hay complejo fijo) */}
      {!fixedComplexId && !userCoords && (
        <View style={styles.gpsBanner}>
          <Text style={styles.gpsText}>
            Activá tu ubicación para ver primero los complejos más cercanos.
          </Text>
          <TouchableOpacity
            onPress={askLocationOnce}
            style={[styles.chip, styles.chipActive, { alignSelf: 'flex-start', marginTop: 6, opacity: gpsBusy ? 0.6 : 1 }]}
            disabled={gpsBusy}
          >
            <Text style={[styles.chipText, styles.chipTextActive]}>
              {gpsBusy ? 'Obteniendo ubicación…' : 'Usar mi ubicación'}
            </Text>
          </TouchableOpacity>
          {!!gpsMsg && <Text style={styles.gpsHint}>{gpsMsg}</Text>}
          {Platform.OS !== 'web' && (
            <TouchableOpacity onPress={() => Linking.openSettings?.()} style={{ marginTop: 4 }}>
              <Text style={{ color: '#1877F2', fontWeight: '700' }}>Abrir ajustes de ubicación</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <Text style={styles.label}>Tipo de cancha</Text>
      <View style={styles.row}>
        {TIPO_OPCIONES.map((t) => {
          const active = tipo === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setTipo((prev) => (prev === t ? null : t))}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.label, { marginTop: 6 }]}>{`Fecha — ${monthLabel}`}</Text>

      <View style={styles.dayStripSlot}>
        {daysCollapsed ? (
          <TouchableOpacity
            onPress={() => setDaysCollapsed(false)}
            activeOpacity={0.9}
            style={[styles.dayCard, styles.dayCardActive]}
          >
            <Text style={[styles.dayMonth, styles.dayMonthActive]}>
              {DAYS_ES[parseYmd(fecha).getDay()]}
            </Text>
            <Text style={[styles.dayNumber, styles.dayNumberActive]}>
              {String(parseYmd(fecha).getDate()).padStart(2, '0')}
            </Text>
          </TouchableOpacity>
        ) : (
          <FlatList
            ref={daysRef}
            horizontal
            data={diasMemo}
            keyExtractor={(it) => it.key}
            renderItem={({ item }) => (
              <DayItem item={item} selected={fecha === item.key} onPress={onSelectDay} />
            )}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          />
        )}
      </View>

      <Text style={[styles.label, { marginTop: 12 }]}>Hora</Text>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {horasOpciones.map((h) => {
          const active = hora === h;
          return (
            <TouchableOpacity
              key={h}
              onPress={() => setHora((prev) => (prev === h ? '' : h))}
              style={[styles.chip, active && styles.chipActive, { marginBottom: 8 }]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{h}</Text>
            </TouchableOpacity>
          );
        })}
        {horasOpciones.length === 0 && (
          <Text style={{ color: '#666' }}>Elegí un tipo para ver los horarios.</Text>
        )}
      </View>

      {loading && (
        <View style={styles.centerMsg}>
          <ActivityIndicator />
          <Text style={{ marginTop: 6, color: '#666' }}>Buscando…</Text>
        </View>
      )}
      {!!err && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#B00020', textAlign: 'center' }}>
            {String(err?.message || err)}
          </Text>
        </View>
      )}
      {!loading && resultados.length === 0 && !!tipo && !!fecha && !!hora && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>Sin resultados para tu búsqueda.</Text>
        </View>
      )}
      {!(!!tipo && !!fecha && !!hora) && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>
            Completá tipo, fecha y hora para ver disponibilidad.
          </Text>
        </View>
      )}
    </View>
  );

  const renderItem = ({ item }) => {
    const disponible = item.disponibles > 0;
    const priceLabel = item.priceLabel || '';
    return (
      <View style={styles.card}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
        </View>

        {!fixedComplexId && (
          <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
        )}
        <View style={{ height: 8 }} />

        <Text style={[styles.badge, disponible ? styles.badgeOk : styles.badgeNo]}>
          {disponible
            ? `Cancha de ${tipo} disponible a las ${hora} hs`
            : `Sin disponibilidad de ${tipo} a las ${hora} hs`}
        </Text>

        {disponible && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Checkout', {
              complejoId: item.id,
              name: item.name,
              address: item.address,
              fecha,
              hora,
              tipo,
              price: priceLabel,
              priceNum: item.priceNum ?? null,
            })}
            style={styles.reserveBtn}
            activeOpacity={0.9}
          >
            <Text style={styles.reserveBtnText}>Reservar</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <FlatList
      data={resultados}
      keyExtractor={(it) => it.id}
      renderItem={renderItem}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={<Header />}
      contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  label: { fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },

  chip: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 14, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '700', color: '#333' },
  chipTextActive: { color: '#fff' },

  dayCard: {
    width: 70, height: 80, borderRadius: 12, borderWidth: 1, borderColor: '#ddd',
    backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
  },
  dayCardActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  dayMonth: { fontSize: 13, color: '#333', marginBottom: 4 },
  dayMonthActive: { color: '#fff' },
  dayNumber: { fontSize: 20, fontWeight: '800', color: '#333' },
  dayNumberActive: { color: '#fff' },
  hoyPill: { position: 'absolute', bottom: 4, fontSize: 10, color: '#0a7', fontWeight: '700' },

  dayStripSlot: { minHeight: 96, justifyContent: 'center' },

  centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 10 },

  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#eee',
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontWeight: '800', marginBottom: 4 },
  price: { fontWeight: '800', color: '#0a7' },
  addr: { color: '#555' },

  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontWeight: '700' },
  badgeOk: { backgroundColor: '#eefaf5', color: '#0a7' },
  badgeNo: { backgroundColor: '#fde7e7', color: '#b00020' },

  reserveBtn: {
    marginTop: 10, backgroundColor: '#0a7', paddingVertical: 10, borderRadius: 10, alignItems: 'center',
  },
  reserveBtnText: { color: '#fff', fontWeight: '800' },

  // Banner mínimo de geolocalización (solo si no hay coords y no hay complejo fijo)
  gpsBanner: {
    backgroundColor: '#F3FAF7',
    borderWidth: 1, borderColor: '#D7F0E3',
    padding: 10, borderRadius: 10, marginBottom: 10,
  },
  gpsText: { color: '#0a7', fontWeight: '700' },
  gpsHint: { color: '#666', marginTop: 4 },
});
