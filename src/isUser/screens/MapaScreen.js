// src/isUser/screens/MapaScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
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

  // 👉 AGREGADO: botón para geolocalizar y centrar en mi ubicación
  const onPressLocate = async () => {
    try {
      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
      }
      if (status !== 'granted') return;

      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const me = { latitude: coords.latitude, longitude: coords.longitude };
      setUserLoc(me);
      centerOn(me);
    } catch (e) {
      // silencioso: no rompe el flujo
    }
  };
  // ← FIN DEL AGREGADO

  return (
    <View style={{ flex: 1 }}>
      {region && (
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={region}
          onPress={onMapPress}
          showsUserLocation={!!userLoc}
          showsMyLocationButton={false}   // 👈 OCULTA el botón nativo en Android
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

      {/* 👉 AGREGADO: FAB de geolocalización */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.85} onPress={onPressLocate}>
        <Ionicons name="locate" size={20} color="#333" />
      </TouchableOpacity>
      {/* ← FIN DEL AGREGADO */}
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

  // 👉 AGREGADO: estilo FAB de geolocalización
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e3e3e3',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
