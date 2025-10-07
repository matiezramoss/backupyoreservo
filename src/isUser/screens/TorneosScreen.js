// // src/isUser/screens/TorneosScreen.js
// import Ionicons from '@expo/vector-icons/Ionicons';
// import { useNavigation } from '@react-navigation/native';
// import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
// import { useEffect, useMemo, useState } from 'react';
// import {
//   ActivityIndicator,
//   FlatList,
//   Image,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
// } from 'react-native';
// import { db } from '../../services/firebase';

// const PLACEHOLDER = 'https://placehold.co/640x360.png?text=Torneo';

// export default function TorneosScreen() {
//   const navigation = useNavigation();
//   const [items, setItems] = useState(null);

//   useEffect(() => {
//     const qref = query(collection(db, 'news'), orderBy('createdAt', 'desc'));
//     const unsub = onSnapshot(qref, (sn) => {
//       const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
//       setItems(arr);
//     });
//     return unsub;
//   }, []);

//   const data = useMemo(() => {
//     if (!Array.isArray(items)) return [];
//     return items.filter((x) => x?.isActive !== false && x?.active !== false && x?.visible !== false);
//   }, [items]);

//   if (!items) {
//     return (
//       <View style={s.center}>
//         <ActivityIndicator />
//         <Text style={{ marginTop: 8 }}>Cargando…</Text>
//       </View>
//     );
//   }

//   if (!data.length) {
//     return (
//       <View style={s.center}>
//         <Text style={{ fontWeight: '800' }}>Sin torneos aún</Text>
//         <Text style={{ color: '#666', marginTop: 6 }}>Pronto habrá novedades.</Text>
//       </View>
//     );
//   }

//   return (
//     <FlatList
//       data={data}
//       keyExtractor={(it) => it.id}
//       contentContainerStyle={{ padding: 14, paddingBottom: 32 }}
//       ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
//       renderItem={({ item }) => {
//         const img =
//           typeof item.image === 'string' && item.image
//             ? item.image
//             : typeof item.photoUrl === 'string' && item.photoUrl
//             ? item.photoUrl
//             : PLACEHOLDER;

//         const createdDate =
//           item.createdAt?.toDate?.()
//             ? item.createdAt.toDate()
//             : typeof item.createdAt === 'number' || typeof item.createdAt === 'string'
//             ? new Date(item.createdAt)
//             : null;

//         return (
//           <TouchableOpacity
//             onPress={() => navigation.navigate('NewsDetailScreen', { id: item.id })}
//             activeOpacity={0.9}
//             style={s.cardWrap}
//           >
//             <View style={s.card}>
//               <View style={s.imgBox}>
//                 <Image source={{ uri: img }} style={s.img} resizeMode="cover" />
//                 <View style={s.imgOverlay} />

//                 {!!createdDate && (
//                   <View style={s.dateBadge}>
//                     <Ionicons name="calendar-outline" size={12} color="#fff" />
//                     <Text style={s.dateTxt}>
//                       {createdDate.toLocaleDateString('es-AR', {
//                         day: '2-digit',
//                         month: 'short',
//                       })}
//                     </Text>
//                   </View>
//                 )}

//                 <View style={s.titleRow}>
//                   <Text style={s.title} numberOfLines={2}>
//                     {item.title || 'Torneo sin nombre'}
//                   </Text>
//                 </View>
//               </View>

//               <View style={s.body}>
//                 {!!item.summary && (
//                   <Text style={s.summary} numberOfLines={3}>
//                     {item.summary}
//                   </Text>
//                 )}

//                 <TouchableOpacity
//                   style={s.btn}
//                   activeOpacity={0.85}
//                   onPress={() => navigation.navigate('NewsDetailScreen', { id: item.id })}
//                 >
//                   <Text style={s.btnTxt}>Ver más</Text>
//                   <Ionicons name="chevron-forward" size={16} color="#fff" />
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </TouchableOpacity>
//         );
//       }}
//     />
//   );
// }

// const s = StyleSheet.create({
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

//   cardWrap: {
//     paddingHorizontal: 4,
//   },
//   card: {
//     backgroundColor: '#fff',
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: '#eee',
//     overflow: 'hidden',
//     shadowColor: '#000',
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     shadowOffset: { width: 0, height: 6 },
//     elevation: 3,
//   },

//   imgBox: {
//     height: 160,
//     position: 'relative',
//     backgroundColor: '#f2f2f2',
//   },
//   img: {
//     ...StyleSheet.absoluteFillObject,
//   },
//   imgOverlay: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(0,0,0,0.25)',
//   },

//   titleRow: {
//     position: 'absolute',
//     bottom: 10,
//     left: 12,
//     right: 12,
//   },
//   title: {
//     color: '#fff',
//     fontSize: 17,
//     fontWeight: '900',
//     textShadowColor: 'rgba(0,0,0,0.25)',
//     textShadowRadius: 6,
//     textShadowOffset: { width: 0, height: 1 },
//   },

//   dateBadge: {
//     position: 'absolute',
//     top: 10,
//     left: 10,
//     backgroundColor: 'rgba(10,167,140,0.9)',
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     borderRadius: 8,
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//   },
//   dateTxt: { color: '#fff', fontWeight: '800', fontSize: 12, textTransform: 'capitalize' },

//   body: {
//     padding: 12,
//   },
//   summary: {
//     color: '#333',
//     fontSize: 14,
//   },

//   btn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'flex-end',
//     backgroundColor: '#0a7',
//     borderRadius: 10,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     gap: 4,
//     marginTop: 10,
//   },
//   btnTxt: {
//     color: '#fff',
//     fontWeight: '800',
//   },
// });

// src/isUser/screens/TorneosScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { db } from '../../services/firebase';

const PLACEHOLDER = 'https://placehold.co/640x360.png?text=Torneo';

export default function TorneosScreen() {
  const navigation = useNavigation();
  const [items, setItems] = useState(null);

  useEffect(() => {
    const qref = query(collection(db, 'news'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(qref, (sn) => {
      const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(arr);
    });
    return unsub;
  }, []);

  const data = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items.filter((x) => x?.isActive !== false && x?.active !== false && x?.visible !== false);
  }, [items]);

  if (!items) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  if (!data.length) {
    return (
      <View style={s.center}>
        <Text style={{ fontWeight: '800' }}>Sin torneos aún</Text>
        <Text style={{ color: '#666', marginTop: 6 }}>Pronto habrá novedades.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(it) => it.id}
      contentContainerStyle={{ padding: 14, paddingBottom: 32 }}
      ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      renderItem={({ item }) => {
        const img =
          typeof item.image === 'string' && item.image
            ? item.image
            : typeof item.photoUrl === 'string' && item.photoUrl
            ? item.photoUrl
            : PLACEHOLDER;

        const createdDate =
          item.createdAt?.toDate?.()
            ? item.createdAt.toDate()
            : typeof item.createdAt === 'number' || typeof item.createdAt === 'string'
            ? new Date(item.createdAt)
            : null;

        return (
          <TouchableOpacity
            onPress={() => navigation.navigate('NewsDetailScreen', { id: item.id })}
            activeOpacity={0.9}
            style={s.cardWrap}
          >
            <View style={s.card}>
              {/* Imagen con overlay y badge de fecha */}
              <View style={s.imgBox}>
                <Image source={{ uri: img }} style={s.img} resizeMode="cover" />
                <View style={s.imgOverlay} />

                {!!createdDate && (
                  <View style={s.dateBadge}>
                    <Ionicons name="calendar-outline" size={12} color="#fff" />
                    <Text style={s.dateTxt}>
                      {createdDate.toLocaleDateString('es-AR', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                )}
              </View>

              {/* Cuerpo: Título + Ver más en la misma fila */}
              <View style={s.body}>
                <View style={s.titleRow}>
                  <Text style={s.title} numberOfLines={1}>
                    {item.title || 'Torneo sin nombre'}
                  </Text>

                  <TouchableOpacity
                    style={s.btn}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('NewsDetailScreen', { id: item.id })}
                  >
                    <Text style={s.btnTxt}>Ver más</Text>
                    <Ionicons name="chevron-forward" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>

                {!!item.summary && (
                  <Text style={s.summary} numberOfLines={3}>
                    {item.summary}
                  </Text>
                )}
              </View>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  cardWrap: {
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },

  imgBox: {
    height: 160,
    position: 'relative',
    backgroundColor: '#f2f2f2',
  },
  img: {
    ...StyleSheet.absoluteFillObject,
  },
  imgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },

  body: { padding: 12 },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
    color: '#111',
    fontSize: 16,
    fontWeight: '900',
  },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a7',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  btnTxt: {
    color: '#fff',
    fontWeight: '800',
  },

  summary: {
    color: '#333',
    fontSize: 14,
    marginTop: 8,
  },

  dateBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(10,167,140,0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dateTxt: { color: '#fff', fontWeight: '800', fontSize: 12, textTransform: 'capitalize' },
});
