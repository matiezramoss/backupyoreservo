// // src/isUser/screens/MapaScreen.js
// import React, { useEffect, useMemo, useRef, useState } from 'react';
// import {
//   View,
//   Text,
//   ActivityIndicator,
//   StyleSheet,
//   Platform,
//   Linking,
//   Alert,
//   Image,
// } from 'react-native';
// import MapView, { Marker, Callout, UrlTile, CalloutSubview } from 'react-native-maps';
// import * as Location from 'expo-location';
// import { subscribeComplejos } from '../../services/complejos';
// import { FontAwesome5, Ionicons } from '@expo/vector-icons';
// import { useFocusEffect } from '@react-navigation/native'; // 👈 clave para detectar cuando entrás a "Mapa"

// const norm = (s) => (typeof s === 'string' ? s.trim() : '');
// const PLACEHOLDER = 'https://placehold.co/280x160.png?text=Complejo';

// // Extrae { latitude, longitude } desde GeoPoint (direccionGeo o direccion)
// function getLatLng(geo) {
//   if (!geo) return null;
//   if (typeof geo.latitude === 'number' && typeof geo.longitude === 'number') {
//     return { latitude: geo.latitude, longitude: geo.longitude };
//   }
//   if (typeof geo._lat === 'number' && typeof geo._long === 'number') {
//     return { latitude: geo._lat, longitude: geo._long };
//   }
//   if (typeof geo.lat === 'number' && typeof geo.lng === 'number') {
//     return { latitude: geo.lat, longitude: geo.lng };
//   }
//   return null;
// }

// async function openExternalMaps(lat, lng, label = '') {
//   const encodedLabel = encodeURIComponent(label || 'Destino');
//   const url =
//     Platform.OS === 'ios'
//       ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${encodedLabel}`
//       : `geo:${lat},${lng}?q=${lat},${lng}(${encodedLabel})`;

//   const can = await Linking.canOpenURL(url);
//   if (can) Linking.openURL(url);
//   else Alert.alert('No se pudo abrir el mapa externo');
// }

// const DEFAULT_REGION = {
//   latitude: -34.6037,
//   longitude: -58.3816,
//   latitudeDelta: 0.2,
//   longitudeDelta: 0.2,
// };

// export default function MapaScreen() {
//   const mapRef = useRef(null);
//   const [items, setItems] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [err, setErr] = useState(null);
//   const [myLoc, setMyLoc] = useState(null);

//   // visibilidad por marker: { [id]: boolean }
//   const [openIds, setOpenIds] = useState({});

//   // ─────────────────────────────────────────────────────────────
//   // 1) Carga de complejos (igual que tenías)
//   useEffect(() => {
//     const unsub = subscribeComplejos(
//       (rows) => {
//         setItems(rows || []);
//         setLoading(false);
//       },
//       (e) => {
//         setErr(e);
//         setLoading(false);
//       }
//     );
//     return unsub;
//   }, []);

//   // ─────────────────────────────────────────────────────────────
//   // 2) Geolocalizar AUTOMÁTICAMENTE al entrar a la pestaña "Mapa"
//   useFocusEffect(
//     React.useCallback(() => {
//       let cancelled = false;

//       (async () => {
//         try {
//           const { status } = await Location.requestForegroundPermissionsAsync();
//           if (status !== 'granted') return;

//           const loc = await Location.getCurrentPositionAsync({
//             accuracy: Location.Accuracy.Balanced,
//           });
//           if (cancelled) return;

//           const coords = {
//             latitude: loc.coords.latitude,
//             longitude: loc.coords.longitude,
//           };
//           setMyLoc(coords);

//           // Centrar suave al entrar
//           if (mapRef.current) {
//             mapRef.current.animateToRegion(
//               { ...coords, latitudeDelta: 0.05, longitudeDelta: 0.05 },
//               350
//             );
//           }
//         } catch {
//           // si falla, no rompemos nada
//         }
//       })();

//       return () => {
//         cancelled = true;
//       };
//     }, [])
//   );
//   // ─────────────────────────────────────────────────────────────

//   const markers = useMemo(() => {
//     return (items || [])
//       .map((x) => {
//         const coords = getLatLng(x?.direccionGeo) || getLatLng(x?.direccion);
//         if (!coords) return null;
//         return {
//           id: x.id || `${coords.latitude},${coords.longitude}`,
//           coords,
//           title: norm(x?.name) || 'Sin nombre',
//           subtitle: norm(x?.address || ''),
//           photoUrl: typeof x?.photoUrl === 'string' && x.photoUrl ? x.photoUrl : PLACEHOLDER,
//         };
//       })
//       .filter(Boolean);
//   }, [items]);

//   const initialRegion = myLoc
//     ? { ...myLoc, latitudeDelta: 0.05, longitudeDelta: 0.05 }
//     : DEFAULT_REGION;

//   const centerOnMe = () => {
//     const target = myLoc || DEFAULT_REGION;
//     if (mapRef.current) {
//       mapRef.current.animateToRegion(
//         { ...target, latitudeDelta: 0.05, longitudeDelta: 0.05 },
//         350
//       );
//     }
//   };

//   const handleMarkerPress = (id) => {
//     // abrir instantáneo este callout
//     setOpenIds((prev) => ({ ...prev, [id]: true }));
//   };

//   const handleClose = (id) => {
//     // cierre instantáneo (sin fade) quitando el contenido
//     setOpenIds((prev) => ({ ...prev, [id]: false }));
//   };

//   if (loading) {
//     return (
//       <View style={styles.center}>
//         <ActivityIndicator />
//         <Text style={{ marginTop: 8 }}>Cargando mapa…</Text>
//       </View>
//     );
//   }

//   if (err) {
//     return (
//       <View style={styles.center}>
//         <Text style={{ color: '#b00', fontWeight: '600' }}>Ups, algo falló</Text>
//         <Text style={{ color: '#666', marginTop: 4 }} numberOfLines={2}>
//           {String(err?.message || err)}
//         </Text>
//       </View>
//     );
//   }

//   return (
//     <View style={{ flex: 1 }}>
//       <MapView
//         ref={mapRef}
//         style={StyleSheet.absoluteFill}
//         initialRegion={initialRegion}
//         showsUserLocation
//       >
//         <UrlTile
//           urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
//           maximumZ={19}
//           flipY={false}
//           zIndex={-1}
//         />

//         {markers.map((m) => {
//           const isOpen = !!openIds[m.id];

//           return (
//             <Marker
//               key={m.id}
//               coordinate={m.coords}
//               onPress={() => handleMarkerPress(m.id)}
//               anchor={{ x: 0.5, y: 1 }}
//               calloutAnchor={{ x: 0.5, y: 0 }}
//             >
//               {/* Pin con pelotita */}
//               <View style={styles.pin}>
//                 <FontAwesome5 name="futbol" size={16} color="#109842ff" />
//               </View>

//               <Callout tooltip>
//                 {/* Si no está abierto, renderizo un "nada" mínimo para que desaparezca de golpe */}
//                 {!isOpen ? (
//                   <View style={{ width: 1, height: 1 }} />
//                 ) : (
//                   <View style={styles.calloutCard}>
//                     {/* X para cierre instantáneo */}
//                     <CalloutSubview onPress={() => handleClose(m.id)} style={styles.calloutClose}>
//                       <Ionicons name="close" size={18} color="#222" />
//                     </CalloutSubview>

//                     <Image source={{ uri: m.photoUrl }} style={styles.calloutImage} />

//                     <Text style={styles.calloutTitle} numberOfLines={1} ellipsizeMode="tail">
//                       {m.title}
//                     </Text>

//                     {!!m.subtitle && (
//                       <Text style={styles.calloutSub} numberOfLines={2} ellipsizeMode="tail">
//                         {m.subtitle}
//                       </Text>
//                     )}

//                     {/* SOLO esto abre el mapa */}
//                     <CalloutSubview
//                       onPress={() =>
//                         openExternalMaps(m.coords.latitude, m.coords.longitude, m.title)
//                       }
//                     >
//                       <Text style={styles.link}>Cómo llegar</Text>
//                     </CalloutSubview>
//                   </View>
//                 )}
//               </Callout>
//             </Marker>
//           );
//         })}
//       </MapView>

//       <View style={styles.fab} onTouchEnd={centerOnMe}>
//         <Ionicons name="locate" size={20} color="#333" />
//       </View>

//       {/* <View style={styles.attribution}>
//         <Text style={styles.attributionText}>© OpenStreetMap contributors</Text>
//       </View> */}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

//   pin: {
//     width: 27,
//     height: 27,
//     borderRadius: 17,
//     backgroundColor: '#ffffffff',
//     borderWidth: 2,
//     borderColor: '#109842ff',
//     alignItems: 'center',
//     justifyContent: 'center',
//     shadowColor: '#000',
//     shadowOpacity: 0.25,
//     shadowRadius: 3,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 4,
//   },

//   calloutCard: {
//     width: 280,
//     maxWidth: 280,
//     backgroundColor: '#fff',
//     borderRadius: 14,
//     padding: 12,
//     paddingTop: 10,
//     borderWidth: 1,
//     borderColor: '#ddd',
//     shadowColor: '#000',
//     shadowOpacity: 0.2,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 3 },
//     elevation: 4,
//   },
//   calloutClose: {
//     position: 'absolute',
//     top: 8,
//     right: 8,
//     width: 24,
//     height: 24,
//     borderRadius: 12,
//     alignItems: 'center',
//     justifyContent: 'center',
//     zIndex: 2,
//   },
//   calloutImage: {
//     width: '100%',
//     height: 120,
//     borderRadius: 10,
//     marginBottom: 10,
//     backgroundColor: '#eee',
//   },
//   calloutTitle: {
//     fontWeight: '800',
//     fontSize: 16,
//     color: '#111',
//     marginRight: 24,
//     marginBottom: 4,
//   },
//   calloutSub: { color: '#666', marginBottom: 10, fontSize: 14, lineHeight: 18 },
//   link: { color: '#0a7', fontWeight: '700', fontSize: 15 },

//   fab: {
//     position: 'absolute',
//     right: 16,
//     bottom: 30,
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderWidth: 1,
//     borderColor: '#e3e3e3',
//     shadowColor: '#000',
//     shadowOpacity: 0.18,
//     shadowRadius: 3,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 3,
//   },

//   attribution: {
//     position: 'absolute',
//     bottom: 6,
//     right: 8,
//     backgroundColor: 'rgba(255,255,255,0.85)',
//     borderRadius: 6,
//     paddingHorizontal: 8,
//     paddingVertical: 3,
//   },
//   attributionText: { fontSize: 10, color: '#333' },
// });



// src/isUser/screens/MapaScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Linking, Image } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import Ionicons from '@expo/vector-icons/Ionicons';
import { subscribeComplejos } from '../../services/complejos';

const DEFAULT_DELTA = { latitudeDelta: 0.03, longitudeDelta: 0.03 };

function getLatLng(c) {
  // GeoPoint de Firestore
  const g = c?.direccionGeo;
  if (g && typeof g._lat === 'number' && typeof g._long === 'number') {
    return { latitude: g._lat, longitude: g._long };
  }
  // Objeto ya normalizado
  const d = c?.direccion;
  if (d && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
    return { latitude: d.latitude, longitude: d.longitude };
  }
  if (d && typeof d.lat === 'number' && typeof d.lng === 'number') {
    return { latitude: d.lat, longitude: d.lng };
  }
  return null;
}

export default function MapaScreen() {
  const mapRef = useRef(null);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [userLoc, setUserLoc] = useState(null);
  const [region, setRegion] = useState(null);

  // Cargar complejos
  useEffect(() => {
    const unsub = subscribeComplejos(
      (rows) => setItems(rows),
      () => {}
    );
    return unsub;
  }, []);

  // Pedir ubicación del usuario (solo para centrar)
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setUserLoc({ latitude: coords.latitude, longitude: coords.longitude });
      } catch (e) {}
    })();
  }, []);

  // Región inicial
  useEffect(() => {
    if (region) return; // ya seteado
    const first = items.find((c) => getLatLng(c));
    if (userLoc) {
      setRegion({ ...userLoc, ...DEFAULT_DELTA });
    } else if (first) {
      setRegion({ ...getLatLng(first), ...DEFAULT_DELTA });
    } else {
      // Rosario aprox como fallback
      setRegion({ latitude: -32.95, longitude: -60.65, ...DEFAULT_DELTA });
    }
  }, [items, userLoc, region]);

  // Lista de marcadores válidos
  const markers = useMemo(
    () =>
      items
        .map((c) => ({ ...c, ll: getLatLng(c) }))
        .filter((c) => !!c.ll),
    [items]
  );

  const centerOn = (ll) => {
    if (!ll || !mapRef.current) return;
    mapRef.current.animateToRegion({ ...ll, ...DEFAULT_DELTA }, 300);
  };

  const openDirections = (c) => {
    const ll = getLatLng(c || selected);
    if (!ll) return;
    const { latitude, longitude } = ll;
    const label = encodeURIComponent((c?.name || selected?.name || 'Destino'));
    const apple = `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${label}`;
    const google = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=&travelmode=driving`;
    const url = Platform.select({ ios: apple, android: google, default: google });
    Linking.openURL(url);
  };

  const onMarkerPress = (c) => {
    setSelected(c);
    centerOn(getLatLng(c));
  };

  const onMapPress = () => {
    // tocar el mapa limpia la selección (esto evita que “quede pegado”)
    if (selected) setSelected(null);
  };

  return (
    <View style={{ flex: 1 }}>
      {region && (
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={region}
          onPress={onMapPress}
          showsUserLocation={!!userLoc}
          toolbarEnabled={false}
          loadingEnabled
        >
          {markers.map((c) => (
            <Marker
              key={c.id}
              coordinate={c.ll}
              onPress={() => onMarkerPress(c)}
            >
              <View style={styles.pin}>
                <Ionicons name="football-outline" size={16} color="#fff" />
              </View>
            </Marker>
          ))}
        </MapView>
      )}

      {/* Card flotante del seleccionado */}
      {selected && (
        <View pointerEvents="box-none" style={styles.cardContainer}>
          <View style={styles.card}>
            <TouchableOpacity
              onPress={() => setSelected(null)}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={18} color="#666" />
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={styles.logo}>
                <Ionicons name="football-outline" size={18} color="#0a7" />
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {selected.name || 'Sin nombre'}
              </Text>
            </View>

            {/* Foto */}
            {selected.photo || selected.photoUrl ? (
              <Image
                source={{ uri: selected.photo || selected.photoUrl }}
                style={styles.photo}
                resizeMode="cover"
              />
            ) : null}

            <Text style={styles.addr} numberOfLines={2}>
              {selected.address || '—'}
            </Text>

            <TouchableOpacity onPress={() => openDirections(selected)} activeOpacity={0.9}>
              <Text style={styles.link}>Cómo llegar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#0a7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  cardContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 20, // despega de la tab bar
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  closeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
    backgroundColor: '#f4f4f4',
    borderRadius: 12,
    padding: 6,
  },
  logo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#0a7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  title: { flex: 1, fontSize: 18, fontWeight: '900', color: '#111' },
  addr: { marginTop: 8, color: '#555' },
  link: { marginTop: 10, color: '#0a7', fontWeight: '800', fontSize: 16 },
  photo: {
    marginTop: 8,
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: '#f3f3f3',
  },
});
