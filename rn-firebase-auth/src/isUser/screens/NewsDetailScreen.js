// src/isUser/screens/NewsDetailScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, StyleSheet, ActivityIndicator, Share, TouchableOpacity } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { db } from '../../services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import Ionicons from '@expo/vector-icons/Ionicons';

const PLACEHOLDER = 'https://placehold.co/800x420.png?text=News';

export default function NewsDetailScreen() {
  const route = useRoute();
  const { id } = route.params || {};
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!id) {
          if (mounted) setItem(null);
          return;
        }
        const snap = await getDoc(doc(db, 'news', id));
        if (mounted) setItem(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  if (!item) {
    return (
      <View style={s.center}>
        <Text style={{ fontWeight: '800' }}>Noticia no encontrada</Text>
      </View>
    );
  }

  const img = typeof item.image === 'string' && item.image
    ? item.image
    : (typeof item.photoUrl === 'string' && item.photoUrl ? item.photoUrl : PLACEHOLDER);

  const createdDate =
    item.createdAt?.toDate?.() ? item.createdAt.toDate()
    : (typeof item.createdAt === 'number' || typeof item.createdAt === 'string') ? new Date(item.createdAt)
    : null;

  const onShare = async () => {
    try {
      await Share.share({
        title: item.title || 'Noticia',
        message: item.summary ? `${item.title}\n\n${item.summary}` : (item.title || 'Noticia'),
      });
    } catch {}
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <Image source={{ uri: img }} style={s.img} />
      <View style={{ padding: 14, gap: 8 }}>
        <Text style={s.title}>{item.title || 'Sin título'}</Text>
        {!!item.summary && <Text style={s.summary}>{item.summary}</Text>}
        {!!createdDate && (
          <Text style={s.meta}>
            {createdDate.toLocaleString()}
          </Text>
        )}
        {!!item.body && <Text style={s.body}>{item.body}</Text>}

        <TouchableOpacity onPress={onShare} style={s.shareBtn} activeOpacity={0.9}>
          <Ionicons name="share-social-outline" size={16} color="#fff" />
          <Text style={s.shareTxt}>Compartir</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  img: { width: '100%', height: 220, backgroundColor: '#f3f3f3' },
  title: { fontSize: 20, fontWeight: '900', color: '#111' },
  summary: { color: '#444' },
  meta: { color: '#777', fontSize: 12 },
  body: { color: '#333', lineHeight: 20, marginTop: 6 },
  shareBtn: { marginTop: 10, backgroundColor: '#0a7', borderRadius: 10, paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  shareTxt: { color: '#fff', fontWeight: '800' },
});
