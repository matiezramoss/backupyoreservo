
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
//   Platform,
//   Modal,
// } from 'react-native';
// import Ionicons from '@expo/vector-icons/Ionicons';
// import MapView, { Marker } from 'react-native-maps';

// import {
//   ownerRead,
//   ownerSet,
//   ownerReplace,
//   ownerUpdateFields,
//   ownerDelete,
//   parseTiposCSV,
//   parseCanchasMap,
//   parseHorariosMap,
// } from '../services/ownerFirestore';

// import { useAuth } from '../context/AuthProvider';

// // ———————————————————————————————————————————————
// // Chips reutilizables
// function Chip({ label, active, onPress, small }) {
//   return (
//     <TouchableOpacity
//       onPress={onPress}
//       style={[
//         styles.chip,
//         small && styles.chipSm,
//         active ? styles.chipActive : styles.chipIdle,
//       ]}
//       activeOpacity={0.9}
//     >
//       <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
//     </TouchableOpacity>
//   );
// }

// // ———————————————————————————————————————————————
// // Componente principal
// export default function OwnerPanelScreen() {
//   const { profile } = useAuth();

//   const [tab, setTab] = useState('fs'); // 'fs' | 'cx' | 'news'
//   // Gate simple: solo render si isOwner
//   if (!profile?.isOwner) {
//     return (
//       <View style={styles.center}>
//         <Text style={{ fontWeight: '800', fontSize: 16 }}>No autorizado</Text>
//         <Text style={{ color: '#666', marginTop: 6, textAlign: 'center' }}>
//           Tu usuario no tiene permisos de Owner.
//         </Text>
//       </View>
//     );
//   }


//   return (
//     <View style={{ flex: 1 }}>
//       {/* Tabs */}
//       <View style={styles.tabsRow}>
//         <Chip label="Firestore" active={tab === 'fs'} onPress={() => setTab('fs')} />
//         <Chip label="Complejo" active={tab === 'cx'} onPress={() => setTab('cx')} />
//         <Chip label="News" active={tab === 'news'} onPress={() => setTab('news')} />
//       </View>

//       {tab === 'fs' && <FirestoreTab />}
//       {tab === 'cx' && <ComplejoTab />}
//       {tab === 'news' && <NewsTab />}
//     </View>
//   );
// }

// // ———————————————————————————————————————————————
// // TAB 1 — Explorador Firestore (Owner)
// function FirestoreTab() {
//   const [colPath, setColPath] = useState('complejos');
//   const [docId, setDocId] = useState('');
//   const [json, setJson] = useState('{\n\n}');
//   const [list, setList] = useState([]);
//   const [selected, setSelected] = useState(null);

//   const read = async () => {
//     try {
//       const r = await ownerRead(colPath, docId || undefined);
//       if (Array.isArray(r)) {
//         setList(r);
//         setSelected(null);
//       } else {
//         setList([]);
//         setSelected(r);
//       }
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   const upsertMerge = async () => {
//     try {
//       const data = JSON.parse(json || '{}');
//       const id = await ownerSet(colPath, docId || undefined, data);
//       setDocId(id);
//       Alert.alert('OK', `Guardado (merge) — id: ${id}`);
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   const replaceAll = async () => {
//     try {
//       if (!docId) throw new Error('Necesitás Document ID para reemplazar (set).');
//       const data = JSON.parse(json || '{}');
//       await ownerReplace(colPath, docId, data);
//       Alert.alert('OK', 'Reemplazado (set).');
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   const del = async () => {
//     try {
//       if (!docId) throw new Error('Necesitás Document ID para borrar.');
//       await ownerDelete(colPath, docId);
//       setSelected(null);
//       setList([]);
//       Alert.alert('OK', 'Documento borrado.');
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   return (
//     <ScrollView contentContainerStyle={styles.panel}>
//       <Text style={styles.h1}>Explorador Firestore (owner)</Text>

//       <Text style={styles.label}>Collection path</Text>
//       <TextInput
//         style={styles.input}
//         value={colPath}
//         onChangeText={setColPath}
//         placeholder="p.ej., complejos / news / users"
//         autoCapitalize="none"
//       />

//       <Text style={styles.label}>Document ID (opcional)</Text>
//       <TextInput
//         style={styles.input}
//         value={docId}
//         onChangeText={setDocId}
//         placeholder="(auto-id si vacío)"
//         autoCapitalize="none"
//       />

//       <Text style={styles.label}>JSON</Text>
//       <TextInput
//         style={[styles.input, { height: 160 }]}
//         value={json}
//         onChangeText={setJson}
//         multiline
//         autoCapitalize="none"
//       />

//       <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
//         <TouchableOpacity onPress={read} style={[styles.btn, styles.btnOk]}>
//           <Text style={styles.btnText}>Leer</Text>
//         </TouchableOpacity>
//         <TouchableOpacity onPress={upsertMerge} style={[styles.btn, styles.btnOk]}>
//           <Text style={styles.btnText}>Crear/Actualizar (merge)</Text>
//         </TouchableOpacity>
//       </View>

//       <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
//         <TouchableOpacity onPress={replaceAll} style={[styles.btn, styles.btnGray]}>
//           <Text style={styles.btnText}>Reemplazar (set)</Text>
//         </TouchableOpacity>
//         <TouchableOpacity onPress={del} style={[styles.btn, styles.btnDanger]}>
//           <Text style={styles.btnText}>Borrar</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Resultado */}
//       {!!list.length && (
//         <View style={{ marginTop: 16 }}>
//           <Text style={styles.label}>Resultados ({list.length})</Text>
//           {list.map((it) => (
//             <View key={it.id} style={styles.card}>
//               <Text style={{ fontWeight: '800' }}>{it.id}</Text>
//               <Text style={{ color: '#666', marginTop: 6 }}>
//                 {JSON.stringify(it, null, 2)}
//               </Text>
//               <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
//                 <Chip
//                   small
//                   label="Seleccionar"
//                   onPress={() => {
//                     setDocId(it.id);
//                     setSelected(it);
//                     setJson(JSON.stringify(it, null, 2));
//                   }}
//                   active
//                 />
//                 <Chip
//                   small
//                   label={it?.isActive ? 'Activo: sí' : 'Activo: no'}
//                   onPress={async () => {
//                     try {
//                       await ownerUpdateFields(colPath, it.id, { isActive: !it?.isActive });
//                       Alert.alert('OK', 'Toggled isActive');
//                     } catch (e) {
//                       Alert.alert('Error', String(e?.message || e));
//                     }
//                   }}
//                 />
//               </View>
//             </View>
//           ))}
//         </View>
//       )}

//       {!!selected && !list.length && (
//         <View style={{ marginTop: 16 }}>
//           <Text style={styles.label}>Documento</Text>
//           <View style={styles.card}>
//             <Text style={{ fontWeight: '800' }}>{selected?.id || '(sin id)'}</Text>
//             <Text style={{ color: '#666', marginTop: 6 }}>
//               {JSON.stringify(selected, null, 2)}
//             </Text>
//             <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
//               <Chip
//                 small
//                 label={selected?.isActive ? 'Activo: sí' : 'Activo: no'}
//                 onPress={async () => {
//                   try {
//                     await ownerUpdateFields(colPath, selected.id, {
//                       isActive: !selected?.isActive,
//                     });
//                     Alert.alert('OK', 'Toggled isActive');
//                   } catch (e) {
//                     Alert.alert('Error', String(e?.message || e));
//                   }
//                 }}
//               />
//             </View>
//           </View>
//         </View>
//       )}
//     </ScrollView>
//   );
// }

// // ———————————————————————————————————————————————
// // TAB 2 — Crear/editar Complejo con chips
// function ComplejoTab() {
//   // Campos base
//   const [cx, setCx] = useState({
//     name: '',
//     address: '',
//     phone: '',
//     photoUrl: '',
//     lat: '',
//     lng: '',
//     tipos: '', // CSV 5,7,11
//     canchas: '', // "5:1,7:2"
//     horarios: '', // "5:20:00|21:00,7:19:00|20:00"
//     isActive: true,
//   });

//   // Chips Tipo
//   const tiposPosibles = [5, 6, 7, 11];
//   const currentTipos = useMemo(() => parseTiposCSV(cx.tipos), [cx.tipos]);

//   const toggleTipo = (t) => {
//     const set = new Set(currentTipos);
//     if (set.has(t)) set.delete(t);
//     else set.add(t);
//     const csv = Array.from(set).sort((a, b) => a - b).join(',');
//     setCx((s) => ({ ...s, tipos: csv }));
//   };

//   // Mini mapa para facilitar coords
//   const [mapOpen, setMapOpen] = useState(false);
//   const center = useMemo(
//     () => ({
//       latitude: Number(cx.lat || -32.95),
//       longitude: Number(cx.lng || -60.65),
//       latitudeDelta: 0.02,
//       longitudeDelta: 0.02,
//     }),
//     [cx.lat, cx.lng]
//   );

//   const pickOnMap = (e) => {
//     const { latitude, longitude } = e.nativeEvent.coordinate;
//     setCx((s) => ({ ...s, lat: String(latitude), lng: String(longitude) }));
//     setMapOpen(false);
//   };

//   // Guardar
//   const save = async () => {
//     try {
//       // Validación mínima
//       if (!cx.name?.trim()) throw new Error('Nombre es requerido');
//       const lat = Number(cx.lat);
//       const lng = Number(cx.lng);
//       if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
//         throw new Error('Lat/Lng inválidos');
//       }

//       const payload = {
//         name: cx.name?.trim(),
//         address: cx.address?.trim() || '',
//         phone: cx.phone?.trim() || '',
//         photoUrl: cx.photoUrl?.trim() || '',
//         direccionGeo: { _lat: lat, _long: lng }, // compatible con tu getLatLng
//         direccion: { lat, lng },
//         tipos: parseTiposCSV(cx.tipos),
//         canchas: parseCanchasMap(cx.canchas),
//         horariosBase: parseHorariosMap(cx.horarios),
//         isActive: !!cx.isActive,
//         updatedAt: new Date().toISOString(),
//       };

//       const id = await ownerSet('complejos', undefined, payload);
//       Alert.alert('OK', `Complejo creado (id: ${id})`);
//       setCx((s) => ({ ...s, name: '', address: '', phone: '', photoUrl: '', lat: '', lng: '' }));
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   // Image Picker (opcional)
//   const pickImage = async () => {
//     try {
//       let ImagePicker;
//       try {
//         ImagePicker = require('expo-image-picker');
//       } catch {
//         ImagePicker = null;
//       }
//       if (!ImagePicker) {
//         Alert.alert(
//           'Falta dependencia',
//           'Instalá "expo-image-picker" para usar la galería, o pega una URL en Foto URL.'
//         );
//         return;
//       }
//       const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//       if (status !== 'granted') {
//         Alert.alert('Permiso denegado', 'No se puede abrir la galería sin permiso.');
//         return;
//       }
//       const res = await ImagePicker.launchImageLibraryAsync({
//         mediaTypes: ImagePicker.MediaTypeOptions.Images,
//         allowsEditing: true,
//         quality: 0.8,
//       });
//       if (res.canceled) return;
//       const uri = res.assets?.[0]?.uri;
//       if (uri) setCx((s) => ({ ...s, photoUrl: uri }));
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   return (
//     <ScrollView contentContainerStyle={styles.panel}>
//       <Text style={styles.h1}>Crear Complejo</Text>

//       <Text style={styles.label}>Nombre</Text>
//       <TextInput style={styles.input} value={cx.name} onChangeText={(v) => setCx((s) => ({ ...s, name: v }))} />

//       <Text style={styles.label}>Dirección</Text>
//       <TextInput style={styles.input} value={cx.address} onChangeText={(v) => setCx((s) => ({ ...s, address: v }))} />

//       <Text style={styles.label}>Teléfono</Text>
//       <TextInput style={styles.input} value={cx.phone} onChangeText={(v) => setCx((s) => ({ ...s, phone: v }))} />

//       <Text style={styles.label}>Foto URL</Text>
//       <View style={{ flexDirection: 'row', gap: 8 }}>
//         <TextInput
//           style={[styles.input, { flex: 1 }]}
//           value={cx.photoUrl}
//           onChangeText={(v) => setCx((s) => ({ ...s, photoUrl: v }))}
//           placeholder="https://..."
//           autoCapitalize="none"
//         />
//         <TouchableOpacity onPress={pickImage} style={[styles.btn, styles.btnGray]}>
//           <Ionicons name="image-outline" size={18} color="#111" />
//           <Text style={[styles.btnText, { marginLeft: 6 }]}>Seleccionar</Text>
//         </TouchableOpacity>
//       </View>

//       <Text style={styles.label}>Lat</Text>
//       <TextInput
//         style={styles.input}
//         value={cx.lat}
//         onChangeText={(v) => setCx((s) => ({ ...s, lat: v }))}
//         keyboardType="decimal-pad"
//       />

//       <Text style={styles.label}>Lng</Text>
//       <TextInput
//         style={styles.input}
//         value={cx.lng}
//         onChangeText={(v) => setCx((s) => ({ ...s, lng: v }))}
//         keyboardType="decimal-pad"
//       />

//       <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
//         <TouchableOpacity onPress={() => setMapOpen(true)} style={[styles.btn, styles.btnOk]}>
//           <Ionicons name="map-outline" size={18} color="#fff" />
//           <Text style={[styles.btnText, { color: '#fff', marginLeft: 6 }]}>Elegir en mapa</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Chips de tipos */}
//       <Text style={styles.label}>Tipos de cancha</Text>
//       <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
//         {tiposPosibles.map((t) => (
//           <Chip key={t} label={String(t)} active={currentTipos.includes(t)} onPress={() => toggleTipo(t)} />
//         ))}
//       </View>

//       <Text style={styles.help}>
//         También podés editar directo:
//         {'\n'}Tipos (CSV) ej: <Text style={styles.kbd}>5,7</Text>
//       </Text>
//       <TextInput
//         style={styles.input}
//         value={cx.tipos}
//         onChangeText={(v) => setCx((s) => ({ ...s, tipos: v }))}
//         placeholder="5,7,11"
//         autoCapitalize="none"
//       />

// <Text style={styles.label}>Canchas (mapa &quot;tipo:cantidad&quot;, ej: 5:1,7:2)</Text>
//       <TextInput
//         style={styles.input}
//         value={cx.canchas}
//         onChangeText={(v) => setCx((s) => ({ ...s, canchas: v }))}
//         placeholder="5:1,7:2"
//         autoCapitalize="none"
//       />

// <Text style={styles.label}>Horarios (mapa &quot;tipo:HH:MM|HH:MM&quot;, ej: 5:20:00|21:00)</Text>
//       <TextInput
//         style={styles.input}
//         value={cx.horarios}
//         onChangeText={(v) => setCx((s) => ({ ...s, horarios: v }))}
//         placeholder="5:20:00|21:00,7:19:00|20:00"
//         autoCapitalize="none"
//       />

//       <View style={styles.row}>
//         <Text style={styles.label}>Activo</Text>
//         <Switch value={!!cx.isActive} onValueChange={(v) => setCx((s) => ({ ...s, isActive: v }))} />
//       </View>

//       <TouchableOpacity onPress={save} style={[styles.btn, styles.btnOk, { marginTop: 12 }]}>
//         <Text style={styles.btnText}>Crear Complejo</Text>
//       </TouchableOpacity>

//       {/* Modal Mapa */}
//       <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
//         <View style={{ flex: 1 }}>
//           <MapView style={{ flex: 1 }} initialRegion={center} onPress={pickOnMap}>
//             {Number(cx.lat) && Number(cx.lng) ? (
//               <Marker coordinate={{ latitude: Number(cx.lat), longitude: Number(cx.lng) }} />
//             ) : null}
//           </MapView>
//           <View style={{ position: 'absolute', top: Platform.select({ ios: 50, android: 20 }), left: 10 }}>
//             <TouchableOpacity onPress={() => setMapOpen(false)} style={[styles.btn, styles.btnGray]}>
//               <Ionicons name="close" size={18} color="#111" />
//               <Text style={[styles.btnText, { marginLeft: 6 }]}>Cerrar</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </Modal>
//     </ScrollView>
//   );
// }

// // ———————————————————————————————————————————————
// // TAB 3 — Crear News/Torneo
// function NewsTab() {
//   const [title, setTitle] = useState('');
//   const [summary, setSummary] = useState(''); // 👈 “cuerpo corto”
//   const [body, setBody] = useState(''); // opcional cuerpo largo
//   const [imageUrl, setImageUrl] = useState('');
//   const [tags, setTags] = useState('torneo');
//   const [isActive, setIsActive] = useState(true);

//   const publish = async () => {
//     try {
//       if (!title.trim()) throw new Error('Título es requerido');
//       const payload = {
//         title: title.trim(),
//         summary: summary.trim(), // 👈 pedido: usar summary como subtítulo
//         body: body.trim(),
//         imageUrl: imageUrl.trim(),
//         tags: tags
//           .split(',')
//           .map((t) => t.trim())
//           .filter(Boolean),
//         isActive: !!isActive,
//         createdAt: new Date().toISOString(),
//       };
//       // Colección plana "news" (un segmento: la función crea doc con auto-id)
//       const id = await ownerSet('news', undefined, payload);
//       Alert.alert('OK', `News publicada (id: ${id})`);
//       setTitle(''); setSummary(''); setBody(''); setImageUrl(''); setTags('torneo'); setIsActive(true);
//     } catch (e) {
//       Alert.alert('Error', String(e?.message || e));
//     }
//   };

//   return (
//     <ScrollView contentContainerStyle={styles.panel}>
//       <Text style={styles.h1}>Publicar News/Torneo</Text>

//       <Text style={styles.label}>Título</Text>
//       <TextInput style={styles.input} value={title} onChangeText={setTitle} />

//       <Text style={styles.label}>Subtítulo (summary)</Text>
//       <TextInput style={styles.input} value={summary} onChangeText={setSummary} />

//       <Text style={styles.label}>Cuerpo (opcional)</Text>
//       <TextInput
//         style={[styles.input, { height: 120 }]}
//         value={body}
//         onChangeText={setBody}
//         multiline
//       />

//       <Text style={styles.label}>Imagen URL</Text>
//       <TextInput
//         style={styles.input}
//         value={imageUrl}
//         onChangeText={setImageUrl}
//         placeholder="https://..."
//         autoCapitalize="none"
//       />

//       <Text style={styles.label}>Tags (coma sep)</Text>
//       <TextInput style={styles.input} value={tags} onChangeText={setTags} placeholder="torneo,oferta" />

//       <View style={styles.row}>
//         <Text style={styles.label}>Activo</Text>
//         <Switch value={isActive} onValueChange={setIsActive} />
//       </View>

//       <TouchableOpacity onPress={publish} style={[styles.btn, styles.btnOk, { marginTop: 12 }]}>
//         <Text style={styles.btnText}>Publicar</Text>
//       </TouchableOpacity>
//     </ScrollView>
//   );
// }

// // ———————————————————————————————————————————————
// // Estilos
// const styles = StyleSheet.create({
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
//   tabsRow: { flexDirection: 'row', gap: 8, padding: 12 },
//   panel: { padding: 16, paddingBottom: 28 },
//   h1: { fontWeight: '900', fontSize: 18, marginBottom: 12 },

//   label: { fontWeight: '700', marginTop: 10, marginBottom: 6 },
//   input: {
//     borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10,
//     paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff',
//   },
//   row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

//   btn: {
//     flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
//     paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
//     borderWidth: 1, borderColor: '#e5e5e5', backgroundColor: '#fff',
//   },
//   btnText: { fontWeight: '800', color: '#111' },
//   btnOk: { backgroundColor: '#0a7', borderColor: '#0a7' },
//   btnGray: { backgroundColor: '#f3f3f3', borderColor: '#e5e5e5' },
//   btnDanger: { backgroundColor: '#b00020', borderColor: '#b00020' },

//   chip: {
//     paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
//     borderWidth: 1, backgroundColor: '#fff',
//   },
//   chipSm: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
//   chipIdle: { borderColor: '#ddd' },
//   chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
//   chipText: { fontWeight: '800', color: '#111' },
//   chipTextActive: { color: '#fff' },

//   card: {
//     marginTop: 8, padding: 12,
//     backgroundColor: '#fff', borderRadius: 12,
//     borderWidth: 1, borderColor: '#eee',
//   },
//   help: { color: '#666', marginTop: 4, marginBottom: 6 },
//   kbd: { backgroundColor: '#eee', paddingHorizontal: 6, borderRadius: 6 },
// });


// src/isOwner/OwnerPanelScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthProvider';
import {
  ownerListDocs,
  ownerGetDoc,
  ownerCreate,
  ownerUpdateFields,
  ownerReplace,
  ownerDelete,
} from '../services/ownerFirestore';

const DEFAULT_COLLECTIONS = ['complejos', 'news', 'users'];

export default function OwnerPanelScreen() {
  const { profile } = useAuth?.() || {};
  const isOwner = profile?.isOwner === true;

  const [collectionPath, setCollectionPath] = useState(DEFAULT_COLLECTIONS[0]);
  const [customCollection, setCustomCollection] = useState('');
  const [loading, setLoading] = useState(false);
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedData, setSelectedData] = useState(null);
  const [filter, setFilter] = useState('');
  const [jsonText, setJsonText] = useState('{}');
  const [busyDoc, setBusyDoc] = useState(false);

  // colección efectiva (chip o input libre)
  const effectiveCollection = useMemo(
    () => (customCollection.trim() ? customCollection.trim() : collectionPath),
    [collectionPath, customCollection]
  );

  useEffect(() => {
    if (!isOwner) return;
    loadDocs();
  }, [isOwner, effectiveCollection]);

  async function loadDocs() {
    try {
      setLoading(true);
      setSelectedId(null);
      setSelectedData(null);
      const rows = await ownerListDocs(effectiveCollection);
      setDocs(rows);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function openDoc(id) {
    try {
      setBusyDoc(true);
      setSelectedId(id);
      const data = await ownerGetDoc(effectiveCollection, id);
      setSelectedData(data);
      setJsonText(prettyJson(data));
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  function prettyJson(obj) {
    // Normalizo Timestamps para lectura
    const replacer = (_k, v) => {
      if (v instanceof Timestamp) return v.toDate().toISOString();
      return v;
    };
    try {
      return JSON.stringify(obj ?? {}, replacer, 2);
    } catch {
      return '{}';
    }
  }

  async function toggleActive(item, value) {
    try {
      await ownerUpdateFields(effectiveCollection, item.id, { isActive: value });
      setDocs((arr) => arr.map((r) => (r.id === item.id ? { ...r, isActive: value } : r)));
      if (selectedId === item.id) {
        setSelectedData((d) => ({ ...(d || {}), isActive: value }));
        setJsonText(prettyJson({ ...(selectedData || {}), isActive: value }));
      }
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  }

  async function onCreate() {
    try {
      setBusyDoc(true);
      const id = await ownerCreate(effectiveCollection, {
        createdAt: Timestamp.now(),
        isActive: true,
      });
      await loadDocs();
      await openDoc(id);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  function parseJsonOrAlert() {
    try {
      const parsed = JSON.parse(jsonText || '{}');
      return parsed;
    } catch (e) {
      Alert.alert('JSON inválido', 'Revisá el formato del JSON del documento.');
      return null;
    }
  }

  async function onMergeUpdate() {
    const data = parseJsonOrAlert();
    if (!data || !selectedId) return;
    try {
      setBusyDoc(true);
      await ownerUpdateFields(effectiveCollection, selectedId, data);
      await openDoc(selectedId);
      await loadDocs();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  async function onReplaceSet() {
    const data = parseJsonOrAlert();
    if (!data || !selectedId) return;
    try {
      setBusyDoc(true);
      await ownerReplace(effectiveCollection, selectedId, data);
      await openDoc(selectedId);
      await loadDocs();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  async function onDelete() {
    if (!selectedId) return;
    Alert.alert(
      'Borrar documento',
      `¿Seguro que querés borrar "${selectedId}" de ${effectiveCollection}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusyDoc(true);
              await ownerDelete(effectiveCollection, selectedId);
              setSelectedId(null);
              setSelectedData(null);
              setJsonText('{}');
              await loadDocs();
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            } finally {
              setBusyDoc(false);
            }
          },
        },
      ]
    );
  }

  const filteredDocs = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((d) => d.id.toLowerCase().includes(q));
  }, [docs, filter]);

  if (!isOwner) {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={28} color="#999" />
        <Text style={{ marginTop: 8, color: '#777' }}>No autorizado (isOwner: false)</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 12 }}>
      {/* Colecciones rápidas */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {DEFAULT_COLLECTIONS.map((c) => {
          const active = !customCollection && collectionPath === c;
          return (
            <TouchableOpacity
              key={c}
              onPress={() => {
                setCustomCollection('');
                setCollectionPath(c);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Input libre de colección */}
      <Text style={[styles.label, { marginTop: 10 }]}>Collection path (libre)</Text>
      <TextInput
        style={styles.input}
        placeholder="p.ej. complejos, news, users"
        value={customCollection}
        onChangeText={setCustomCollection}
        autoCapitalize="none"
      />

      {/* Acciones de colección */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'center' }}>
        <TouchableOpacity style={styles.btn} onPress={loadDocs}>
          <Ionicons name="refresh" size={16} color="#fff" />
          <Text style={styles.btnText}>Recargar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={onCreate}>
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.btnText}>Crear doc</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Buscar por ID…"
          value={filter}
          onChangeText={setFilter}
          autoCapitalize="none"
        />
      </View>

      <View style={{ flex: 1, flexDirection: 'row', gap: 12, marginTop: 10 }}>
        {/* Lista de documentos */}
        <View style={[styles.card, { flex: 1 }]}>
          <Text style={styles.h2}>
            {effectiveCollection} <Text style={styles.muted}>({filteredDocs.length})</Text>
          </Text>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator />
              <Text style={styles.muted}>Cargando…</Text>
            </View>
          ) : (
            <FlatList
              data={filteredDocs}
              keyExtractor={(it) => it.id}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item }) => {
                const activeRow = selectedId === item.id;
                return (
                  <TouchableOpacity
                    onPress={() => openDoc(item.id)}
                    style={[styles.row, activeRow && styles.rowActive]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.id}
                      </Text>
                      {!!item.createdAt && (
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {new Date(item.createdAt).toLocaleString()}
                        </Text>
                      )}
                    </View>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={[styles.kbd, { marginBottom: 4 }]}>isActive</Text>
                      <Switch
                        value={!!item.isActive}
                        onValueChange={(v) => toggleActive(item, v)}
                      />
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        {/* Detalle / editor JSON */}
        <View style={[styles.card, { flex: 1.2 }]}>
          <Text style={styles.h2}>
            Detalle {selectedId ? `— ${selectedId}` : ''}
          </Text>

          {busyDoc && (
            <View style={[styles.center, { paddingVertical: 10 }]}>
              <ActivityIndicator />
            </View>
          )}

          {!selectedId ? (
            <Text style={styles.muted}>Seleccioná un documento para ver/editar.</Text>
          ) : (
            <ScrollView style={{ flex: 1 }}>
              {/* Vista rápida de pares clave:valor */}
              {selectedData && (
                <View style={{ marginBottom: 10 }}>
                  {Object.keys(selectedData).map((k) => (
                    <View key={k} style={styles.kv}>
                      <Text style={styles.kvKey}>{k}</Text>
                      <Text style={styles.kvVal} numberOfLines={2}>
                        {renderValue(selectedData[k])}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.label}>JSON del documento</Text>
              <TextInput
                style={[styles.inputMono, { height: 220 }]}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                value={jsonText}
                onChangeText={setJsonText}
              />

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <TouchableOpacity style={styles.btn} onPress={onMergeUpdate}>
                  <Ionicons name="save-outline" size={16} color="#fff" />
                  <Text style={styles.btnText}>Actualizar (merge)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: '#6b7280' }]}
                  onPress={onReplaceSet}
                >
                  <Ionicons name="swap-vertical-outline" size={16} color="#fff" />
                  <Text style={styles.btnText}>Reemplazar (set)</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }} />
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: '#b91c1c' }]}
                  onPress={onDelete}
                >
                  <Ionicons name="trash-outline" size={16} color="#fff" />
                  <Text style={styles.btnText}>Borrar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </View>
  );
}

function renderValue(v) {
  if (v instanceof Timestamp) return v.toDate().toISOString();
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: '#6b7280' },

  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '800', color: '#333' },
  chipTextActive: { color: '#fff' },

  label: { fontWeight: '800', marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.select({ ios: 10, android: 8 }),
  },
  inputMono: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 10,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
    fontSize: 13,
  },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0a7',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btnText: { color: '#fff', fontWeight: '800' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  h2: { fontSize: 16, fontWeight: '900', marginBottom: 8 },
  row: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#eee',
    backgroundColor: '#fff',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowActive: { borderColor: '#0a7' },
  rowTitle: { fontWeight: '800', color: '#111', maxWidth: '90%' },
  rowSub: { color: '#6b7280', fontSize: 12 },
  kbd: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f7f7f7',
    fontWeight: '800',
  },
  kv: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  kvKey: { fontWeight: '800', minWidth: 90, color: '#374151' },
  kvVal: { flex: 1, color: '#111' },
});
