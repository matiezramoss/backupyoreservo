// src/isUser/screens/MapaScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { subscribeComplejos } from '../../services/complejos';

const DEFAULT_DELTA = { latitudeDelta: 0.03, longitudeDelta: 0.03 };

// 🔧 Normaliza cualquier forma de coordenadas (GeoPoint u objeto)
function getLatLng(c) {
  // 1) GeoPoint típico en 'direccionGeo'
  const g1 = c?.direccionGeo;
  if (g1 && typeof g1.latitude === 'number' && typeof g1.longitude === 'number') {
    return { latitude: g1.latitude, longitude: g1.longitude };
  }
  // 2) GeoPoint u objeto con latitude/longitude en 'direccion'
  const g2 = c?.direccion;
  if (g2 && typeof g2.latitude === 'number' && typeof g2.longitude === 'number') {
    return { latitude: g2.latitude, longitude: g2.longitude };
  }
  // 3) Objetos con lat/lng en distintos campos
  const d = c?.direccion || c?.coords || c?.coordenadas || c?.location;
  const lat = Number(d?.lat ?? d?.latitude);
  const lng = Number(d?.lng ?? d?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { latitude: lat, longitude: lng };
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

  // Botón para geolocalizar y centrar en mi ubicación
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
          // 👇 fuerza Google Maps nativo en Android
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          // 👇 evita “lite mode” y caches que a veces desplazan marcadores al alejar
          cacheEnabled={Platform.OS === 'android' ? false : undefined}
          liteMode={Platform.OS === 'android' ? false : undefined}
        >
          {markers.map((c) => (
            <Marker
              key={c.id}
              coordinate={c.ll}
              onPress={() => onMarkerPress(c)}
              // 👇 ancla exacto al centro del círculo custom
              anchor={{ x: 0.5, y: 0.5 }}
              centerOffset={{ x: 0, y: 0 }}
              tracksViewChanges={false}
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

      {/* FAB de geolocalización */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.85} onPress={onPressLocate}>
        <Ionicons name="locate" size={20} color="#333" />
      </TouchableOpacity>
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
