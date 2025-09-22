// src/isUser/screens/MapaScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Platform, Linking, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker, Callout, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import { subscribeComplejos } from '../../services/complejos';

const norm = (s) => (typeof s === 'string' ? s.trim() : '');

// Extrae { latitude, longitude } desde el campo direccionGeo
function getLatLng(direccionGeo) {
  if (!direccionGeo) return null;

  // GeoPoint real { latitude, longitude }
  if (typeof direccionGeo.latitude === 'number' && typeof direccionGeo.longitude === 'number') {
    return { latitude: direccionGeo.latitude, longitude: direccionGeo.longitude };
  }
  // Consola muestra {_lat,_long}
  if (typeof direccionGeo._lat === 'number' && typeof direccionGeo._long === 'number') {
    return { latitude: direccionGeo._lat, longitude: direccionGeo._long };
  }
  // Variante {lat,lng}
  if (typeof direccionGeo.lat === 'number' && typeof direccionGeo.lng === 'number') {
    return { latitude: direccionGeo.lat, longitude: direccionGeo.lng };
  }
  return null;
}

async function openExternalMaps(lat, lng, label = '') {
  const encodedLabel = encodeURIComponent(label || 'Destino');
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${encodedLabel}`
      : `geo:${lat},${lng}?q=${lat},${lng}(${encodedLabel})`;

  const can = await Linking.canOpenURL(url);
  if (can) Linking.openURL(url);
  else Alert.alert('No se pudo abrir el mapa externo');
}

const DEFAULT_REGION = {
  latitude: -34.6037,
  longitude: -58.3816,
  latitudeDelta: 0.2,
  longitudeDelta: 0.2,
};

export default function MapaScreen() {
  const mapRef = useRef(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  // guardamos última ubicación del usuario para "centrarme"
  const [myLoc, setMyLoc] = useState(null);

  useEffect(() => {
    const unsub = subscribeComplejos(
      (rows) => {
        setItems(rows || []);
        setLoading(false);
      },
      (e) => {
        setErr(e);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  // pedir permiso y obtener ubicación actual
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setMyLoc({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      } catch {
        // ignoramos error, seguimos con default
      }
    })();
  }, []);

  const markers = useMemo(() => {
    const list = (items || [])
      .map((x) => {
        const coords = getLatLng(x?.direccionGeo ?? x?.direccion); // usa direccionGeo primero
        if (!coords) return null;
        return {
          id: x.id || `${coords.latitude},${coords.longitude}`,
          coords,
          title: norm(x?.name) || 'Sin nombre',
          subtitle: norm(x?.address || ''),
        };
      })
      .filter(Boolean);

    console.log('[MAP] items:', items.length, 'markers:', list.length);
    if (items[0]) console.log('[MAP] ejemplo direccionGeo:', items[0].direccionGeo);
    return list;
  }, [items]);

  const initialRegion = myLoc
    ? { ...myLoc, latitudeDelta: 0.05, longitudeDelta: 0.05 }
    : DEFAULT_REGION;

  const centerOnMe = () => {
    if (!mapRef.current || !myLoc) return;
    mapRef.current.animateToRegion(
      { ...myLoc, latitudeDelta: 0.05, longitudeDelta: 0.05 },
      450
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando mapa…</Text>
      </View>
    );
  }

  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ color: '#b00', fontWeight: '600' }}>Ups, algo falló</Text>
        <Text style={{ color: '#666', marginTop: 4 }} numberOfLines={2}>
          {String(err?.message || err)}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        showsUserLocation
      >
        {/* OpenStreetMap tiles */}
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
          zIndex={-1}
        />

        {markers.map((m) => (
          <Marker key={m.id} coordinate={m.coords} title={m.title} description={m.subtitle}>
            <Callout onPress={() => openExternalMaps(m.coords.latitude, m.coords.longitude, m.title)}>
              <View style={{ maxWidth: 220 }}>
                <Text style={styles.calloutTitle}>{m.title}</Text>
                {!!m.subtitle && <Text style={styles.calloutSub}>{m.subtitle}</Text>}
                <Text style={styles.link}>Cómo llegar</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Botón flotante "centrarme" (iOS/Android) */}
      <TouchableOpacity
        onPress={centerOnMe}
        activeOpacity={0.8}
        style={styles.fab}
      >
        <Text style={{ fontWeight: '700' }}>◎</Text>
      </TouchableOpacity>

      {/* Atribución OSM (requerida) */}
      <View style={styles.attribution}>
        <Text style={styles.attributionText}>© OpenStreetMap contributors</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  calloutTitle: { fontWeight: '700', marginBottom: 4 },
  calloutSub: { color: '#666', marginBottom: 6 },
  link: { color: '#0a7', fontWeight: '600' },

  fab: {
    position: 'absolute',
    right: 16,
    bottom: 80,
    backgroundColor: 'white',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    elevation: 2,
  },

  attribution: {
    position: 'absolute',
    bottom: 6,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  attributionText: { fontSize: 10, color: '#333' },
});
