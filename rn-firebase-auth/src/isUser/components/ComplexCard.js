import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

const PLACEHOLDER = 'https://placehold.co/120x80/png?text=Cancha';

function toDisplay(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  const lat = v?.latitude ?? v?._lat;
  const lng = v?.longitude ?? v?._long;
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
  return '';
}

export default function ComplexCard({ item }) {
  const nameLabel = toDisplay(item?.name) || 'Sin nombre';
  // AHORA usa address; si no existe, intenta con direccion
  const addressLabel = toDisplay(item?.address ?? item?.direccion);
  const phoneLabel = toDisplay(item?.phone);

  let tiposLabel = '—';
  if (Array.isArray(item?.tipos) && item.tipos.length) {
    tiposLabel = item.tipos.map((x) => String(x)).join(' · ');
  }

  const uri =
    typeof item?.photoUrl === 'string' && item.photoUrl ? item.photoUrl : PLACEHOLDER;

  return (
    <View style={styles.card}>
      <Image source={{ uri }} style={styles.photo} />

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{nameLabel}</Text>

        {!!addressLabel && (
          <Text style={styles.line} numberOfLines={1}>{addressLabel}</Text>
        )}

        {/* {!!phoneLabel && (
          <Text style={styles.line} numberOfLines={1}>{phoneLabel}</Text>
        )} */}

        <Text style={styles.tags}>Canchas de: {tiposLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    marginHorizontal: 12,
    marginVertical: 6,
  },
  photo: { width: 120, height: 80, borderRadius: 10, backgroundColor: '#f2f2f2' },
  info: { flex: 1, justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: '#111' },
  line: { marginTop: 2, color: '#555' },
  tags: { marginTop: 6, color: '#333' },
});
