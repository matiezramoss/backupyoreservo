// // src/isOwner/OwnerPanelScreen.js
// import React, { useMemo, useState } from 'react';
// import {
//   Alert,
//   ScrollView,
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   Switch,
//   Modal,
//   Platform,
// } from 'react-native';
// import Ionicons from '@expo/vector-icons/Ionicons';
// import * as ImagePicker from 'expo-image-picker';
// import MapView, { Marker } from 'react-native-maps';

// import {
//   ownerRead,
//   ownerSet,
//   ownerList,
//   ownerUpdateFields,
// } from '../services/ownerFirestore';
// import { uploadImageFromUri } from '../services/storage';

// const TIPOS_POSIBLES = [5, 6, 7, 11];

// const asFloat = (v) => {
//   const n = Number(String(v).replace(',', '.'));
//   return Number.isFinite(n) ? n : null;
// };
// const normHour = (s) => {
//   const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})$/);
//   if (!m) return null;
//   const hh = Math.min(23, Math.max(0, Number(m[1])));
//   const mm = Math.min(59, Math.max(0, Number(m[2])));
//   return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
// };

// const Chip = ({ active, label, onPress }) => (
//   <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipActive]} activeOpacity={0.8}>
//     <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
//   </TouchableOpacity>
// );
// const MiniBtn = ({ icon, onPress, danger }) => (
//   <TouchableOpacity onPress={onPress} style={[styles.miniBtn, danger && styles.miniBtnDanger]}>
//     <Ionicons name={icon} size={16} color={danger ? '#b00020' : '#111'} />
//   </TouchableOpacity>
// );
// const Btn = ({ label, onPress, kind = 'primary', style }) => {
//   const bg = kind === 'danger' ? '#b00020' : kind === 'secondary' ? '#555' : '#0a7';
//   return (
//     <TouchableOpacity onPress={onPress} style={[styles.btn, { backgroundColor: bg }, style]} activeOpacity={0.9}>
//       <Text style={styles.btnText}>{label}</Text>
//     </TouchableOpacity>
//   );
// };

// export default function OwnerPanelScreen() {
//   const [tab, setTab] = useState('fs'); // fs | cx | news

//   // ====== Explorador visual ======
//   const [colChoice, setColChoice] = useState('complejos');
//   const [customPath, setCustomPath] = useState('');
//   const effectivePath = customPath.trim() || colChoice;

//   const [docs, setDocs] = useState([]);
//   const [cursor, setCursor] = useState(null);
//   const [selectedDoc, setSelectedDoc] = useState(null);
//   const [loadingList, setLoadingList] = useState(false);
//   const [loadingDoc, setLoadingDoc] = useState(false);

//   const commonCols = ['complejos', 'news', 'users'];

//   const listDocs = async (reset = true) => {
//     try {
//       setLoadingList(true);
//       const { rows, nextCursor } = await ownerList(effectivePath, 20, reset ? null : cursor);
//       setDocs((prev) => (reset ? rows : [...prev, ...rows]));
//       setCursor(nextCursor);
//       setSelectedDoc(null);
//     } catch (e) {
//       Alert.alert('Error listando', String(e?.message || e));
//     } finally {
//       setLoadingList(false);
//     }
//   };

//   const loadDoc = async (id) => {
//     try {
//       setLoadingDoc(true);
//       const d = await ownerRead(effectivePath, id);
//       setSelectedDoc(d);
//     } catch (e) {
//       Alert.alert('Error leyendo doc', String(e?.message || e));
//     } finally {
//       setLoadingDoc(false);
//     }
//   };

//   const toggleActive = async (value) => {
//     if (!selectedDoc?.id) return;
//     try {
//       await ownerUpdateFields(effectivePath, selectedDoc.id, { isActive: !!value });
//       setSelectedDoc((s) => ({ ...s, isActive: !!value }));
//     } catch (e) {
//       Alert.alert('Error actualizando', String(e?.message || e));
//     }
//   };

//   // ====== Complejo (chips + coords picker + upload imagen) ======
//   const [cx, setCx] = useState({
//     name: '',
//     address: '',
//     phone: '',
//     photoUrl: '',
//     imageUri: '',
//     lat: '',
//     lng: '',
//     isActive: true,
//     tipos: new Set([5]),
//     canchas: { 5: 1 },
//     horarios: { 5: ['20:00'] },
//     precios: {}, // {5: 35000, 7: 40000, ...}
//   });

//   const tiposArray = useMemo(() => Array.from(cx.tipos).sort((a, b) => a - b), [cx.tipos]);

//   const toggleTipo = (t) => {
//     setCx((s) => {
//       const next = new Set(s.tipos);
//       if (next.has(t)) next.delete(t); else next.add(t);
//       const canchas = { ...s.canchas };
//       const horarios = { ...s.horarios };
//       const precios = { ...s.precios };
//       for (const k of next) {
//         if (!canchas[k]) canchas[k] = 1;
//         if (!horarios[k]) horarios[k] = ['20:00'];
//         if (precios[k] == null) precios[k] = 0;
//       }
//       for (const k of Object.keys(canchas)) if (!next.has(Number(k))) delete canchas[k];
//       for (const k of Object.keys(horarios)) if (!next.has(Number(k))) delete horarios[k];
//       for (const k of Object.keys(precios)) if (!next.has(Number(k))) delete precios[k];
//       return { ...s, tipos: next, canchas, horarios, precios };
//     });
//   };
//   const stepCancha = (t, delta) => {
//     setCx((s) => ({ ...s, canchas: { ...(s.canchas || {}), [t]: Math.max(0, (s.canchas?.[t] || 0) + delta) } }));
//   };
//   const addHora = (t, value) => {
//     const v = normHour(value);
//     if (!v) return Alert.alert('Hora inválida', 'Formato HH:MM (ej: 21:00)');
//     setCx((s) => {
//       const arr = [...(s.horarios?.[t] || [])];
//       if (!arr.includes(v)) arr.push(v);
//       arr.sort();
//       return { ...s, horarios: { ...(s.horarios || {}), [t]: arr } };
//     });
//   };
//   const removeHora = (t, h) => {
//     setCx((s) => ({ ...s, horarios: { ...(s.horarios || {}), [t]: (s.horarios?.[t] || []).filter(x => x !== h) } }));
//   };
//   const setPrecio = (t, v) => {
//     const n = Number(String(v).replace(/\./g, '').replace(',', '.'));
//     if (!Number.isFinite(n)) return;
//     setCx((s) => ({ ...s, precios: { ...(s.precios || {}), [t]: Math.max(0, Math.round(n)) } }));
//   };

//   const [coordsModal, setCoordsModal] = useState(false);
//   const defaultRegion = {
//     latitude: cx.lat ? Number(cx.lat) : -34.6037,
//     longitude: cx.lng ? Number(cx.lng) : -58.3816,
//     latitudeDelta: 0.05,
//     longitudeDelta: 0.05,
//   };
//   const [pickedCoord, setPickedCoord] = useState(
//     cx.lat && cx.lng ? { latitude: Number(cx.lat), longitude: Number(cx.lng) } : null
//   );

//   const handlePickCoords = () => setCoordsModal(true);
//   const onMapPress = (e) => {
//     const { latitude, longitude } = e.nativeEvent.coordinate;
//     setPickedCoord({ latitude, longitude });
//   };
//   const confirmCoords = () => {
//     if (!pickedCoord) return setCoordsModal(false);
//     setCx((s) => ({ ...s, lat: String(pickedCoord.latitude), lng: String(pickedCoord.longitude) }));
//     setCoordsModal(false);
//   };

//   const pickImage = async (setter) => {
//     const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//     if (status !== 'granted') return Alert.alert('Permiso denegado', 'No se puede abrir la galería.');
//     const res = await ImagePicker.launchImageLibraryAsync({
//       mediaTypes: ImagePicker.MediaTypeOptions.Images,
//       quality: 0.85,
//     });
//     if (res.canceled) return;
//     const uri = res.assets?.[0]?.uri;
//     if (uri) setter(uri);
//   };

//   const handleCreateComplejo = async () => {
//     try {
//       if (!cx.name?.trim()) return Alert.alert('Falta nombre');
//       const lat = asFloat(cx.lat);
//       const lng = asFloat(cx.lng);
//       if (lat == null || lng == null) return Alert.alert('Lat/Lng inválidos');

//       // 1) crear doc para conseguir ID (auto-ID)
//       const base = {
//         name: cx.name.trim(),
//         address: cx.address?.trim() || '',
//         phone: cx.phone?.trim() || '',
//         photoUrl: cx.photoUrl?.trim() || '',
//         isActive: !!cx.isActive,
//         tipos: Array.from(cx.tipos).sort((a, b) => a - b),
//         canchas: cx.canchas,
//         horariosBase: cx.horarios,
//         precios: cx.precios, // {5: 35000, 7: 40000, ...}
//         direccion: { latitude: lat, longitude: lng },
//         createdAt: null,
//       };
//       const id = await ownerSet('complejos', null, base, true);

//       // 2) si hay imagen local, subir a Storage y actualizar photoUrl
//       if (cx.imageUri) {
//         const url = await uploadImageFromUri(cx.imageUri, `images/complejos/${id}.jpg`);
//         await ownerUpdateFields('complejos', id, { photoUrl: url });
//       }

//       Alert.alert('Listo', `Complejo creado (ID: ${id})`);
//       setCx((s) => ({ ...s, name: '', imageUri: '' }));
//     } catch (e) {
//       Alert.alert('Error creando complejo', String(e?.message || e));
//     }
//   };

//   // ====== News (summary + imagen desde galería) ======
//   const [news, setNews] = useState({
//     title: '',
//     summary: '',
//     body: '',
//     imageUrl: '',
//     imageUri: '',
//     tags: 'torneo',
//   });

//   const handlePublishNews = async () => {
//     try {
//       if (!news.title.trim()) return Alert.alert('Falta título');

//       // 1) crear doc base (auto-ID)
//       const base = {
//         title: news.title.trim(),
//         summary: news.summary?.trim() || '', // 👈 Cuerpo → summary
//         body: news.body?.trim() || '',
//         imageUrl: news.imageUrl?.trim() || '',
//         tags: (news.tags || '').split(',').map(t => t.trim()).filter(Boolean),
//         createdAt: null,
//       };
//       const id = await ownerSet('news', null, base, true);

//       // 2) si seleccionó imagen local, subir y actualizar imageUrl
//       if (news.imageUri) {
//         const url = await uploadImageFromUri(news.imageUri, `images/news/${id}.jpg`);
//         await ownerUpdateFields('news', id, { imageUrl: url });
//       }

//       Alert.alert('Publicado', `news/${id}`);
//       setNews((s) => ({ ...s, title: '', summary: '', body: '', imageUrl: '', imageUri: '' }));
//     } catch (e) {
//       Alert.alert('Error al publicar', String(e?.message || e));
//     }
//   };

//   return (
//     <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
//       {/* Tabs */}
//       <View style={styles.tabs}>
//         <Chip label="Firestore" active={tab === 'fs'} onPress={() => setTab('fs')} />
//         <Chip label="Complejo" active={tab === 'cx'} onPress={() => setTab('cx')} />
//         <Chip label="News" active={tab === 'news'} onPress={() => setTab('news')} />
//       </View>

//       {/* ===== Explorador visual ===== */}
//       {tab === 'fs' && (
//         <View>
//           <Text style={styles.h1}>Explorador Firestore (visual)</Text>

//           <Text style={styles.label}>Colección rápida</Text>
//           <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
//             {commonCols.map((c) => (
//               <Chip key={c} label={c} active={colChoice === c && !customPath} onPress={() => { setColChoice(c); setCustomPath(''); }} />
//             ))}
//           </View>

//           <Text style={styles.label}>o Path personalizado</Text>
//           <TextInput
//             style={styles.input}
//             placeholder="complejos / news / complejos/ABC/reservas"
//             value={customPath}
//             onChangeText={setCustomPath}
//             autoCapitalize="none"
//             autoCorrect={false}
//           />

//           <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
//             <Btn label="Listar" onPress={() => listDocs(true)} />
//             <Btn label="Más" kind="secondary" onPress={() => listDocs(false)} />
//           </View>

//           {/* Lista de docs */}
//           <View style={styles.docList}>
//             <Text style={styles.subLabel}>Documentos</Text>
//             {loadingList && <Text style={{ color: '#666', marginTop: 6 }}>Cargando…</Text>}
//             {!loadingList && docs.length === 0 && <Text style={{ color: '#999', marginTop: 6 }}>—</Text>}
//             {docs.map((d) => (
//               <TouchableOpacity key={d.id} onPress={() => loadDoc(d.id)} style={styles.docItem} activeOpacity={0.8}>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.docTitle} numberOfLines={1}>
//                     {d.title || d.name || d.id}
//                   </Text>
//                   <Text style={styles.docSub} numberOfLines={1}>
//                     {d.summary || d.address || d.email || d.createdAt?.toDate?.()?.toLocaleString?.() || d.id}
//                   </Text>
//                 </View>
//                 <Ionicons name="chevron-forward" size={16} color="#999" />
//               </TouchableOpacity>
//             ))}
//           </View>

//           {/* Detalle del doc seleccionado */}
//           {selectedDoc && (
//             <View style={styles.docDetail}>
//               <Text style={styles.h1}>Detalle</Text>

//               {'isActive' in selectedDoc && (
//                 <View style={[styles.row, { alignItems: 'center', marginBottom: 8 }]}>
//                   <Text style={styles.label}>Activo</Text>
//                   <Switch value={!!selectedDoc.isActive} onValueChange={toggleActive} />
//                 </View>
//               )}

//               <Text style={styles.label}>Campos</Text>
//               <TextInput
//                 style={[
//                   styles.input,
//                   {
//                     height: 200,
//                     fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
//                   },
//                 ]}
//                 editable={false}
//                 multiline
//                 value={JSON.stringify(selectedDoc, null, 2)}
//               />
//             </View>
//           )}
//         </View>
//       )}

//       {/* ===== Complejo ===== */}
//       {tab === 'cx' && (
//         <View>
//           <Text style={styles.h1}>Crear Complejo</Text>

//           <Text style={styles.label}>Nombre</Text>
//           <TextInput style={styles.input} value={cx.name} onChangeText={(v)=>setCx(s=>({...s,name:v}))} />

//           <Text style={styles.label}>Dirección</Text>
//           <TextInput style={styles.input} value={cx.address} onChangeText={(v)=>setCx(s=>({...s,address:v}))} />

//           <Text style={styles.label}>Teléfono</Text>
//           <TextInput style={styles.input} value={cx.phone} onChangeText={(v)=>setCx(s=>({...s,phone:v}))} />

//           <Text style={styles.label}>Foto URL (opcional)</Text>
//           <TextInput style={styles.input} value={cx.photoUrl} onChangeText={(v)=>setCx(s=>({...s,photoUrl:v}))} />

//           <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
//             <Btn label="Elegir imagen" kind="secondary" onPress={() => pickImage((uri)=>setCx(s=>({...s,imageUri:uri})))} />
//             {!!cx.imageUri && <Text style={{ alignSelf: 'center', color: '#0a7', fontWeight: '700' }}>Imagen seleccionada</Text>}
//           </View>

//           <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
//             <View style={{ flex: 1 }}>
//               <Text style={styles.label}>Lat</Text>
//               <TextInput style={styles.input} keyboardType="decimal-pad" value={cx.lat} onChangeText={(v)=>setCx(s=>({...s,lat:v}))} />
//             </View>
//             <View style={{ flex: 1 }}>
//               <Text style={styles.label}>Lng</Text>
//               <TextInput style={styles.input} keyboardType="decimal-pad" value={cx.lng} onChangeText={(v)=>setCx(s=>({...s,lng:v}))} />
//             </View>
//           </View>
//           <Btn label="Elegir en mapa" kind="secondary" onPress={handlePickCoords} />

//           <Text style={styles.label}>Tipos de cancha</Text>
//           <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
//             {TIPOS_POSIBLES.map((t) => (
//               <Chip key={t} label={String(t)} active={cx.tipos.has(t)} onPress={() => toggleTipo(t)} />
//             ))}
//           </View>

//           {/* Canchas + Precios + Horarios por tipo */}
//           {tiposArray.map((t) => (
//             <View key={`row-${t}`} style={styles.box}>
//               <Text style={styles.boxTitle}>Cancha {t}</Text>

//               <View style={[styles.row, { alignItems: 'center' }]}>
//                 <Text style={styles.subLabel}>Cantidad</Text>
//                 <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
//                   <MiniBtn icon="remove" onPress={() => stepCancha(t, -1)} />
//                   <Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '800' }}>
//                     {cx.canchas?.[t] ?? 0}
//                   </Text>
//                   <MiniBtn icon="add" onPress={() => stepCancha(t, +1)} />
//                 </View>
//               </View>

//               <View style={[styles.row, { alignItems: 'center', marginTop: 8 }]}>
//                 <Text style={styles.subLabel}>Precio AR$</Text>
//                 <TextInput
//                   style={[styles.input, { flex: 1 }]}
//                   value={String(cx.precios?.[t] ?? 0)}
//                   onChangeText={(v)=>setPrecio(t, v)}
//                   keyboardType="number-pad"
//                 />
//               </View>

//               <Text style={[styles.subLabel, { marginTop: 10 }]}>Horarios</Text>
//               <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
//                 {(cx.horarios?.[t] || []).map((h) => (
//                   <View key={h} style={styles.hourPill}>
//                     <Text style={styles.hourText}>{h}</Text>
//                     <TouchableOpacity onPress={() => removeHora(t, h)}>
//                       <Ionicons name="close" size={14} color="#666" />
//                     </TouchableOpacity>
//                   </View>
//                 ))}
//               </View>

//               <View style={[styles.row, { marginTop: 8 }]}>
//                 <TextInput
//                   placeholder="HH:MM"
//                   style={[styles.input, { flex: 1 }]}
//                   onSubmitEditing={(e)=>addHora(t, e.nativeEvent.text)}
//                   returnKeyType="done"
//                 />
//                 <MiniBtn icon="add-circle-outline" onPress={() => { /* submit con teclado */ }} />
//               </View>
//             </View>
//           ))}

//           <View style={[styles.row, { alignItems: 'center', marginTop: 12 }]}>
//             <Text style={styles.label}>Activo</Text>
//             <Switch value={cx.isActive} onValueChange={(v)=>setCx(s=>({...s,isActive:v}))} />
//           </View>

//           <Btn label="Crear Complejo" onPress={handleCreateComplejo} style={{ marginTop: 14 }} />
//         </View>
//       )}

//       {/* ===== News ===== */}
//       {tab === 'news' && (
//         <View>
//           <Text style={styles.h1}>Publicar News/Torneo</Text>

//           <Text style={styles.label}>Título</Text>
//           <TextInput style={styles.input} value={news.title} onChangeText={(v)=>setNews(s=>({...s,title:v}))} />

//           <Text style={styles.label}>Cuerpo (summary)</Text>
//           <TextInput
//             style={[styles.input, { height: 100 }]}
//             value={news.summary}
//             onChangeText={(v)=>setNews(s=>({...s,summary:v}))}
//             multiline
//           />

//           <Text style={styles.label}>Contenido largo (opcional)</Text>
//           <TextInput
//             style={[styles.input, { height: 120 }]}
//             value={news.body}
//             onChangeText={(v)=>setNews(s=>({...s,body:v}))}
//             multiline
//           />

//           <Text style={styles.label}>Imagen URL (opcional)</Text>
//           <TextInput style={styles.input} value={news.imageUrl} onChangeText={(v)=>setNews(s=>({...s,imageUrl:v}))} />

//           <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
//             <Btn label="Elegir imagen" kind="secondary" onPress={() => pickImage((uri)=>setNews(s=>({...s,imageUri:uri})))} />
//             {!!news.imageUri && <Text style={{ alignSelf: 'center', color: '#0a7', fontWeight: '700' }}>Imagen seleccionada</Text>}
//           </View>

//           <Text style={styles.label}>Tags (coma sep)</Text>
//           <TextInput style={styles.input} value={news.tags} onChangeText={(v)=>setNews(s=>({...s,tags:v}))} />

//           <Btn label="Publicar" onPress={handlePublishNews} style={{ marginTop: 14 }} />
//         </View>
//       )}

//       <Text style={{ color: '#999', marginTop: 20 }}>
//         Owner Panel — visible solo con {'{ isOwner: true }'}
//       </Text>

//       {/* ===== Modal picker de coordenadas ===== */}
//       <Modal visible={coordsModal} transparent animationType="slide" onRequestClose={()=>setCoordsModal(false)}>
//         <View style={styles.modalBackdrop}>
//           <View style={styles.modalCard}>
//             <Text style={{ fontWeight: '900', marginBottom: 8 }}>Elegir coordenadas</Text>
//             <MapView
//               style={{ flex: 1, borderRadius: 10 }}
//               initialRegion={defaultRegion}
//               onPress={onMapPress}
//             >
//               {pickedCoord && <Marker coordinate={pickedCoord} />}
//             </MapView>
//             <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
//               <Btn label="Cancelar" kind="secondary" onPress={()=>setCoordsModal(false)} />
//               <Btn label="Usar estas coords" onPress={confirmCoords} />
//             </View>
//           </View>
//         </View>
//       </Modal>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   tabs: { flexDirection: 'row', gap: 8, marginBottom: 10 },
//   chip: {
//     paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
//     borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff',
//   },
//   chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
//   chipText: { fontWeight: '700', color: '#333' },
//   chipTextActive: { color: '#fff' },

//   h1: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
//   label: { fontWeight: '800', marginTop: 10, marginBottom: 6 },
//   subLabel: { fontWeight: '700', color: '#111', marginRight: 8 },

//   input: {
//     height: 44, paddingHorizontal: 12, borderRadius: 10,
//     borderWidth: 1, borderColor: '#e3e3e3', backgroundColor: '#fff',
//   },

//   row: { flexDirection: 'row', gap: 10 },

//   btn: {
//     paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12,
//     alignItems: 'center',
//   },
//   btnText: { color: '#fff', fontWeight: '800' },

//   miniBtn: {
//     paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#ddd',
//     backgroundColor: '#fff',
//   },
//   miniBtnDanger: { borderColor: '#f3b0b0', backgroundColor: '#fff0f0' },

//   box: {
//     marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#eee', backgroundColor: '#fff',
//   },
//   boxTitle: { fontWeight: '900', marginBottom: 6 },

//   hourPill: {
//     flexDirection: 'row', alignItems: 'center', gap: 6,
//     backgroundColor: '#f3f8f6', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
//   },
//   hourText: { fontWeight: '800', color: '#0a7' },

//   // Explorador
//   docList: { marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: '#eee', backgroundColor: '#fff' },
//   docItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f1f1', flexDirection: 'row', alignItems: 'center', gap: 10 },
//   docTitle: { fontWeight: '800', color: '#111' },
//   docSub: { color: '#666', fontSize: 12 },

//   docDetail: { marginTop: 12 },

//   // Modal coords
//   modalBackdrop: {
//     flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 16,
//   },
//   modalCard: {
//     backgroundColor: '#fff', borderRadius: 14, padding: 12, height: 420,
//   },
// });




// src/isOwner/OwnerPanelScreen.js
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Platform,
  Modal,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MapView, { Marker } from 'react-native-maps';

import {
  ownerRead,
  ownerSet,
  ownerReplace,
  ownerUpdateFields,
  ownerDelete,
  parseTiposCSV,
  parseCanchasMap,
  parseHorariosMap,
} from '../services/ownerFirestore';

import { useAuth } from '../context/AuthProvider';

// ———————————————————————————————————————————————
// Chips reutilizables
function Chip({ label, active, onPress, small }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        small && styles.chipSm,
        active ? styles.chipActive : styles.chipIdle,
      ]}
      activeOpacity={0.9}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ———————————————————————————————————————————————
// Componente principal
export default function OwnerPanelScreen() {
  const { profile } = useAuth();

  const [tab, setTab] = useState('fs'); // 'fs' | 'cx' | 'news'
  // Gate simple: solo render si isOwner
  if (!profile?.isOwner) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '800', fontSize: 16 }}>No autorizado</Text>
        <Text style={{ color: '#666', marginTop: 6, textAlign: 'center' }}>
          Tu usuario no tiene permisos de Owner.
        </Text>
      </View>
    );
  }


  return (
    <View style={{ flex: 1 }}>
      {/* Tabs */}
      <View style={styles.tabsRow}>
        <Chip label="Firestore" active={tab === 'fs'} onPress={() => setTab('fs')} />
        <Chip label="Complejo" active={tab === 'cx'} onPress={() => setTab('cx')} />
        <Chip label="News" active={tab === 'news'} onPress={() => setTab('news')} />
      </View>

      {tab === 'fs' && <FirestoreTab />}
      {tab === 'cx' && <ComplejoTab />}
      {tab === 'news' && <NewsTab />}
    </View>
  );
}

// ———————————————————————————————————————————————
// TAB 1 — Explorador Firestore (Owner)
function FirestoreTab() {
  const [colPath, setColPath] = useState('complejos');
  const [docId, setDocId] = useState('');
  const [json, setJson] = useState('{\n\n}');
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);

  const read = async () => {
    try {
      const r = await ownerRead(colPath, docId || undefined);
      if (Array.isArray(r)) {
        setList(r);
        setSelected(null);
      } else {
        setList([]);
        setSelected(r);
      }
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  const upsertMerge = async () => {
    try {
      const data = JSON.parse(json || '{}');
      const id = await ownerSet(colPath, docId || undefined, data);
      setDocId(id);
      Alert.alert('OK', `Guardado (merge) — id: ${id}`);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  const replaceAll = async () => {
    try {
      if (!docId) throw new Error('Necesitás Document ID para reemplazar (set).');
      const data = JSON.parse(json || '{}');
      await ownerReplace(colPath, docId, data);
      Alert.alert('OK', 'Reemplazado (set).');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  const del = async () => {
    try {
      if (!docId) throw new Error('Necesitás Document ID para borrar.');
      await ownerDelete(colPath, docId);
      setSelected(null);
      setList([]);
      Alert.alert('OK', 'Documento borrado.');
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <Text style={styles.h1}>Explorador Firestore (owner)</Text>

      <Text style={styles.label}>Collection path</Text>
      <TextInput
        style={styles.input}
        value={colPath}
        onChangeText={setColPath}
        placeholder="p.ej., complejos / news / users"
        autoCapitalize="none"
      />

      <Text style={styles.label}>Document ID (opcional)</Text>
      <TextInput
        style={styles.input}
        value={docId}
        onChangeText={setDocId}
        placeholder="(auto-id si vacío)"
        autoCapitalize="none"
      />

      <Text style={styles.label}>JSON</Text>
      <TextInput
        style={[styles.input, { height: 160 }]}
        value={json}
        onChangeText={setJson}
        multiline
        autoCapitalize="none"
      />

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <TouchableOpacity onPress={read} style={[styles.btn, styles.btnOk]}>
          <Text style={styles.btnText}>Leer</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={upsertMerge} style={[styles.btn, styles.btnOk]}>
          <Text style={styles.btnText}>Crear/Actualizar (merge)</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <TouchableOpacity onPress={replaceAll} style={[styles.btn, styles.btnGray]}>
          <Text style={styles.btnText}>Reemplazar (set)</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={del} style={[styles.btn, styles.btnDanger]}>
          <Text style={styles.btnText}>Borrar</Text>
        </TouchableOpacity>
      </View>

      {/* Resultado */}
      {!!list.length && (
        <View style={{ marginTop: 16 }}>
          <Text style={styles.label}>Resultados ({list.length})</Text>
          {list.map((it) => (
            <View key={it.id} style={styles.card}>
              <Text style={{ fontWeight: '800' }}>{it.id}</Text>
              <Text style={{ color: '#666', marginTop: 6 }}>
                {JSON.stringify(it, null, 2)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <Chip
                  small
                  label="Seleccionar"
                  onPress={() => {
                    setDocId(it.id);
                    setSelected(it);
                    setJson(JSON.stringify(it, null, 2));
                  }}
                  active
                />
                <Chip
                  small
                  label={it?.isActive ? 'Activo: sí' : 'Activo: no'}
                  onPress={async () => {
                    try {
                      await ownerUpdateFields(colPath, it.id, { isActive: !it?.isActive });
                      Alert.alert('OK', 'Toggled isActive');
                    } catch (e) {
                      Alert.alert('Error', String(e?.message || e));
                    }
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      )}

      {!!selected && !list.length && (
        <View style={{ marginTop: 16 }}>
          <Text style={styles.label}>Documento</Text>
          <View style={styles.card}>
            <Text style={{ fontWeight: '800' }}>{selected?.id || '(sin id)'}</Text>
            <Text style={{ color: '#666', marginTop: 6 }}>
              {JSON.stringify(selected, null, 2)}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Chip
                small
                label={selected?.isActive ? 'Activo: sí' : 'Activo: no'}
                onPress={async () => {
                  try {
                    await ownerUpdateFields(colPath, selected.id, {
                      isActive: !selected?.isActive,
                    });
                    Alert.alert('OK', 'Toggled isActive');
                  } catch (e) {
                    Alert.alert('Error', String(e?.message || e));
                  }
                }}
              />
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

// ———————————————————————————————————————————————
// TAB 2 — Crear/editar Complejo con chips
function ComplejoTab() {
  // Campos base
  const [cx, setCx] = useState({
    name: '',
    address: '',
    phone: '',
    photoUrl: '',
    lat: '',
    lng: '',
    tipos: '', // CSV 5,7,11
    canchas: '', // "5:1,7:2"
    horarios: '', // "5:20:00|21:00,7:19:00|20:00"
    isActive: true,
  });

  // Chips Tipo
  const tiposPosibles = [5, 6, 7, 11];
  const currentTipos = useMemo(() => parseTiposCSV(cx.tipos), [cx.tipos]);

  const toggleTipo = (t) => {
    const set = new Set(currentTipos);
    if (set.has(t)) set.delete(t);
    else set.add(t);
    const csv = Array.from(set).sort((a, b) => a - b).join(',');
    setCx((s) => ({ ...s, tipos: csv }));
  };

  // Mini mapa para facilitar coords
  const [mapOpen, setMapOpen] = useState(false);
  const center = useMemo(
    () => ({
      latitude: Number(cx.lat || -32.95),
      longitude: Number(cx.lng || -60.65),
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    }),
    [cx.lat, cx.lng]
  );

  const pickOnMap = (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setCx((s) => ({ ...s, lat: String(latitude), lng: String(longitude) }));
    setMapOpen(false);
  };

  // Guardar
  const save = async () => {
    try {
      // Validación mínima
      if (!cx.name?.trim()) throw new Error('Nombre es requerido');
      const lat = Number(cx.lat);
      const lng = Number(cx.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error('Lat/Lng inválidos');
      }

      const payload = {
        name: cx.name?.trim(),
        address: cx.address?.trim() || '',
        phone: cx.phone?.trim() || '',
        photoUrl: cx.photoUrl?.trim() || '',
        direccionGeo: { _lat: lat, _long: lng }, // compatible con tu getLatLng
        direccion: { lat, lng },
        tipos: parseTiposCSV(cx.tipos),
        canchas: parseCanchasMap(cx.canchas),
        horariosBase: parseHorariosMap(cx.horarios),
        isActive: !!cx.isActive,
        updatedAt: new Date().toISOString(),
      };

      const id = await ownerSet('complejos', undefined, payload);
      Alert.alert('OK', `Complejo creado (id: ${id})`);
      setCx((s) => ({ ...s, name: '', address: '', phone: '', photoUrl: '', lat: '', lng: '' }));
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  // Image Picker (opcional)
  const pickImage = async () => {
    try {
      let ImagePicker;
      try {
        ImagePicker = require('expo-image-picker');
      } catch {
        ImagePicker = null;
      }
      if (!ImagePicker) {
        Alert.alert(
          'Falta dependencia',
          'Instalá "expo-image-picker" para usar la galería, o pega una URL en Foto URL.'
        );
        return;
      }
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'No se puede abrir la galería sin permiso.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      if (res.canceled) return;
      const uri = res.assets?.[0]?.uri;
      if (uri) setCx((s) => ({ ...s, photoUrl: uri }));
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <Text style={styles.h1}>Crear Complejo</Text>

      <Text style={styles.label}>Nombre</Text>
      <TextInput style={styles.input} value={cx.name} onChangeText={(v) => setCx((s) => ({ ...s, name: v }))} />

      <Text style={styles.label}>Dirección</Text>
      <TextInput style={styles.input} value={cx.address} onChangeText={(v) => setCx((s) => ({ ...s, address: v }))} />

      <Text style={styles.label}>Teléfono</Text>
      <TextInput style={styles.input} value={cx.phone} onChangeText={(v) => setCx((s) => ({ ...s, phone: v }))} />

      <Text style={styles.label}>Foto URL</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={cx.photoUrl}
          onChangeText={(v) => setCx((s) => ({ ...s, photoUrl: v }))}
          placeholder="https://..."
          autoCapitalize="none"
        />
        <TouchableOpacity onPress={pickImage} style={[styles.btn, styles.btnGray]}>
          <Ionicons name="image-outline" size={18} color="#111" />
          <Text style={[styles.btnText, { marginLeft: 6 }]}>Seleccionar</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Lat</Text>
      <TextInput
        style={styles.input}
        value={cx.lat}
        onChangeText={(v) => setCx((s) => ({ ...s, lat: v }))}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Lng</Text>
      <TextInput
        style={styles.input}
        value={cx.lng}
        onChangeText={(v) => setCx((s) => ({ ...s, lng: v }))}
        keyboardType="decimal-pad"
      />

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        <TouchableOpacity onPress={() => setMapOpen(true)} style={[styles.btn, styles.btnOk]}>
          <Ionicons name="map-outline" size={18} color="#fff" />
          <Text style={[styles.btnText, { color: '#fff', marginLeft: 6 }]}>Elegir en mapa</Text>
        </TouchableOpacity>
      </View>

      {/* Chips de tipos */}
      <Text style={styles.label}>Tipos de cancha</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {tiposPosibles.map((t) => (
          <Chip key={t} label={String(t)} active={currentTipos.includes(t)} onPress={() => toggleTipo(t)} />
        ))}
      </View>

      <Text style={styles.help}>
        También podés editar directo:
        {'\n'}Tipos (CSV) ej: <Text style={styles.kbd}>5,7</Text>
      </Text>
      <TextInput
        style={styles.input}
        value={cx.tipos}
        onChangeText={(v) => setCx((s) => ({ ...s, tipos: v }))}
        placeholder="5,7,11"
        autoCapitalize="none"
      />

<Text style={styles.label}>Canchas (mapa &quot;tipo:cantidad&quot;, ej: 5:1,7:2)</Text>
      <TextInput
        style={styles.input}
        value={cx.canchas}
        onChangeText={(v) => setCx((s) => ({ ...s, canchas: v }))}
        placeholder="5:1,7:2"
        autoCapitalize="none"
      />

<Text style={styles.label}>Horarios (mapa &quot;tipo:HH:MM|HH:MM&quot;, ej: 5:20:00|21:00)</Text>
      <TextInput
        style={styles.input}
        value={cx.horarios}
        onChangeText={(v) => setCx((s) => ({ ...s, horarios: v }))}
        placeholder="5:20:00|21:00,7:19:00|20:00"
        autoCapitalize="none"
      />

      <View style={styles.row}>
        <Text style={styles.label}>Activo</Text>
        <Switch value={!!cx.isActive} onValueChange={(v) => setCx((s) => ({ ...s, isActive: v }))} />
      </View>

      <TouchableOpacity onPress={save} style={[styles.btn, styles.btnOk, { marginTop: 12 }]}>
        <Text style={styles.btnText}>Crear Complejo</Text>
      </TouchableOpacity>

      {/* Modal Mapa */}
      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <View style={{ flex: 1 }}>
          <MapView style={{ flex: 1 }} initialRegion={center} onPress={pickOnMap}>
            {Number(cx.lat) && Number(cx.lng) ? (
              <Marker coordinate={{ latitude: Number(cx.lat), longitude: Number(cx.lng) }} />
            ) : null}
          </MapView>
          <View style={{ position: 'absolute', top: Platform.select({ ios: 50, android: 20 }), left: 10 }}>
            <TouchableOpacity onPress={() => setMapOpen(false)} style={[styles.btn, styles.btnGray]}>
              <Ionicons name="close" size={18} color="#111" />
              <Text style={[styles.btnText, { marginLeft: 6 }]}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ———————————————————————————————————————————————
// TAB 3 — Crear News/Torneo
function NewsTab() {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState(''); // 👈 “cuerpo corto”
  const [body, setBody] = useState(''); // opcional cuerpo largo
  const [imageUrl, setImageUrl] = useState('');
  const [tags, setTags] = useState('torneo');
  const [isActive, setIsActive] = useState(true);

  const publish = async () => {
    try {
      if (!title.trim()) throw new Error('Título es requerido');
      const payload = {
        title: title.trim(),
        summary: summary.trim(), // 👈 pedido: usar summary como subtítulo
        body: body.trim(),
        imageUrl: imageUrl.trim(),
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isActive: !!isActive,
        createdAt: new Date().toISOString(),
      };
      // Colección plana "news" (un segmento: la función crea doc con auto-id)
      const id = await ownerSet('news', undefined, payload);
      Alert.alert('OK', `News publicada (id: ${id})`);
      setTitle(''); setSummary(''); setBody(''); setImageUrl(''); setTags('torneo'); setIsActive(true);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <Text style={styles.h1}>Publicar News/Torneo</Text>

      <Text style={styles.label}>Título</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Subtítulo (summary)</Text>
      <TextInput style={styles.input} value={summary} onChangeText={setSummary} />

      <Text style={styles.label}>Cuerpo (opcional)</Text>
      <TextInput
        style={[styles.input, { height: 120 }]}
        value={body}
        onChangeText={setBody}
        multiline
      />

      <Text style={styles.label}>Imagen URL</Text>
      <TextInput
        style={styles.input}
        value={imageUrl}
        onChangeText={setImageUrl}
        placeholder="https://..."
        autoCapitalize="none"
      />

      <Text style={styles.label}>Tags (coma sep)</Text>
      <TextInput style={styles.input} value={tags} onChangeText={setTags} placeholder="torneo,oferta" />

      <View style={styles.row}>
        <Text style={styles.label}>Activo</Text>
        <Switch value={isActive} onValueChange={setIsActive} />
      </View>

      <TouchableOpacity onPress={publish} style={[styles.btn, styles.btnOk, { marginTop: 12 }]}>
        <Text style={styles.btnText}>Publicar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ———————————————————————————————————————————————
// Estilos
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  tabsRow: { flexDirection: 'row', gap: 8, padding: 12 },
  panel: { padding: 16, paddingBottom: 28 },
  h1: { fontWeight: '900', fontSize: 18, marginBottom: 12 },

  label: { fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1, borderColor: '#e5e5e5', backgroundColor: '#fff',
  },
  btnText: { fontWeight: '800', color: '#111' },
  btnOk: { backgroundColor: '#0a7', borderColor: '#0a7' },
  btnGray: { backgroundColor: '#f3f3f3', borderColor: '#e5e5e5' },
  btnDanger: { backgroundColor: '#b00020', borderColor: '#b00020' },

  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
    borderWidth: 1, backgroundColor: '#fff',
  },
  chipSm: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  chipIdle: { borderColor: '#ddd' },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '800', color: '#111' },
  chipTextActive: { color: '#fff' },

  card: {
    marginTop: 8, padding: 12,
    backgroundColor: '#fff', borderRadius: 12,
    borderWidth: 1, borderColor: '#eee',
  },
  help: { color: '#666', marginTop: 4, marginBottom: 6 },
  kbd: { backgroundColor: '#eee', paddingHorizontal: 6, borderRadius: 6 },
});
