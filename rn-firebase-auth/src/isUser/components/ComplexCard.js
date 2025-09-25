// import React from 'react';
// import { View, Text, Image, StyleSheet } from 'react-native';

// const PLACEHOLDER = 'https://placehold.co/120x80/png?text=Cancha';

// function toDisplay(v) {
//   if (v == null) return '';
//   if (typeof v === 'string' || typeof v === 'number') return String(v);
//   const lat = v?.latitude ?? v?._lat;
//   const lng = v?.longitude ?? v?._long;
//   if (typeof lat === 'number' && typeof lng === 'number') {
//     return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
//   }
//   return '';
// }

// export default function ComplexCard({ item }) {
//   const nameLabel = toDisplay(item?.name) || 'Sin nombre';
//   // AHORA usa address; si no existe, intenta con direccion
//   const addressLabel = toDisplay(item?.address ?? item?.direccion);
//   const phoneLabel = toDisplay(item?.phone);

//   let tiposLabel = '—';
//   if (Array.isArray(item?.tipos) && item.tipos.length) {
//     tiposLabel = item.tipos.map((x) => String(x)).join(' · ');
//   }

//   const uri =
//     typeof item?.photoUrl === 'string' && item.photoUrl ? item.photoUrl : PLACEHOLDER;

//   return (
//     <View style={styles.card}>
//       <Image source={{ uri }} style={styles.photo} />

//       <View style={styles.info}>
//         <Text style={styles.name} numberOfLines={1}>{nameLabel}</Text>

//         {!!addressLabel && (
//           <Text style={styles.line} numberOfLines={1}>{addressLabel}</Text>
//         )}

//         {/* {!!phoneLabel && (
//           <Text style={styles.line} numberOfLines={1}>{phoneLabel}</Text>
//         )} */}

//         <Text style={styles.tags}>Canchas de: {tiposLabel}</Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   card: {
//     flexDirection: 'row',
//     gap: 12,
//     padding: 12,
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: '#eee',
//     marginHorizontal: 12,
//     marginVertical: 6,
//   },
//   photo: { width: 120, height: 80, borderRadius: 10, backgroundColor: '#f2f2f2' },
//   info: { flex: 1, justifyContent: 'center' },
//   name: { fontSize: 16, fontWeight: '700', color: '#111' },
//   line: { marginTop: 2, color: '#555' },
//   tags: { marginTop: 6, color: '#333' },
// });



// src/isUser/components/ComplexCard.js
import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function ComplexCard({ item }) {
  const navigation = useNavigation();

  const photo = item.photo || item.photoUrl || null;
  const priceLabel = item.price ? (/^\$/.test(item.price) ? item.price : `$${item.price}`) : '';

  const goDetail = () => {
    navigation.navigate('ComplejoDetalle', { complejoId: item.id });
  };

  return (
    <TouchableOpacity onPress={goDetail} activeOpacity={0.9} style={styles.card}>
      <View style={styles.rowTop}>
        <Text style={styles.name} numberOfLines={1}>{item.name || 'Sin nombre'}</Text>
        {!!priceLabel && <Text style={styles.price}>{priceLabel}</Text>}
      </View>

      <Text style={styles.addr} numberOfLines={1}>{item.address || '—'}</Text>

      <View style={{ height: 8 }} />

      {/* Foto */}
      {photo ? (
        <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={[styles.photo, styles.phPlaceholder]}>
          <Text style={{ color: '#999', fontWeight: '700' }}>Sin foto</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
    marginHorizontal: 12,
   marginVertical: 6
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontWeight: '900', color: '#111' },
  price: { fontWeight: '900', color: '#0a7' },
  addr: { color: '#555', marginTop: 2 },
  photo: {
    marginTop: 10,
    width: '100%',
    height: 140,
    borderRadius: 10,
    backgroundColor: '#f3f3f3',
  },
  phPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
