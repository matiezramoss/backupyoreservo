// src/isUser/screens/TorneosScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useNavigation } from '@react-navigation/native';

const PLACEHOLDER = 'https://placehold.co/640x360.png?text=News';

export default function TorneosScreen() {
  const navigation = useNavigation();
  const [items, setItems] = useState(null);

  useEffect(() => {
    const qref = query(collection(db, 'news'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(qref, (sn) => {
      const arr = sn.docs.map(d => ({ id: d.id, ...d.data() }));
      setItems(arr);
    });
    return unsub;
  }, []);

  const data = useMemo(() => {
    if (!Array.isArray(items)) return [];
    // filtrar visibles/activos si existen esos flags
    return items.filter(x => x?.isActive !== false && x?.active !== false && x?.visible !== false);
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
        <Text style={{ fontWeight: '800' }}>Sin noticias</Text>
        <Text style={{ color: '#666', marginTop: 6 }}>Pronto habrá novedades.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(it) => it.id}
      contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      renderItem={({ item }) => {
        const img = typeof item.image === 'string' && item.image
          ? item.image
          : (typeof item.photoUrl === 'string' && item.photoUrl ? item.photoUrl : PLACEHOLDER);

        const createdDate =
          item.createdAt?.toDate?.() ? item.createdAt.toDate()
          : (typeof item.createdAt === 'number' || typeof item.createdAt === 'string') ? new Date(item.createdAt)
          : null;

        return (
          <TouchableOpacity
            onPress={() => navigation.navigate('NewsDetailScreen', { id: item.id })}
            activeOpacity={0.9}
            style={s.card}
          >
            <Image source={{ uri: img }} style={s.img} />
            <View style={{ padding: 10 }}>
              <Text style={s.title} numberOfLines={2}>{item.title || 'Sin título'}</Text>
              {!!item.summary && <Text style={s.summary} numberOfLines={2}>{item.summary}</Text>}
              {!!createdDate && (
                <Text style={s.meta}>
                  {createdDate.toLocaleDateString()}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', overflow: 'hidden' },
  img: { width: '100%', height: 160, backgroundColor: '#f2f2f2' },
  title: { fontWeight: '900', color: '#111', fontSize: 16 },
  summary: { marginTop: 4, color: '#555' },
  meta: { marginTop: 6, color: '#888', fontSize: 12 },
});
