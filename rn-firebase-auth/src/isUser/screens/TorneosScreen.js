// src/isUser/screens/TorneosScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';

function normalizeItem(d) {
  const data = d.data() || {};
  const title =
    data.title ??
    data.titulo ??
    (typeof data.noticias === 'string' ? data.noticias : 'Sin título');

  const summary =
    data.summary ??
    data.descripcion ??
    data.subtitle ??
    (typeof data.text === 'string' ? data.text : '');

  // createdAt puede ser Timestamp o string; lo normalizamos a millis cuando se pueda
  let createdAtMs = null;
  const ca = data.createdAt;
  if (ca && typeof ca === 'object' && typeof ca.toMillis === 'function') {
    createdAtMs = ca.toMillis();
  } else if (typeof ca === 'number') {
    createdAtMs = ca;
  } else if (typeof ca === 'string') {
    const t = Date.parse(ca);
    createdAtMs = Number.isFinite(t) ? t : null;
  }

  return {
    id: d.id,
    title: String(title || 'Sin título'),
    summary: summary ? String(summary) : '',
    createdAtMs,
    type: data.type ?? 'general',
  };
}

export default function TorneosScreen() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'news'),
      (snap) => {
        const rows = snap.docs.map(normalizeItem);
        // Orden descendente por fecha (los que no tienen createdAt quedan al final)
        rows.sort((a, b) => {
          const am = a.createdAtMs ?? -Infinity;
          const bm = b.createdAtMs ?? -Infinity;
          return bm - am;
        });
        setItems(rows);
      },
      (e) => setErr(e)
    );
    return unsub;
  }, []);

  if (!items && !err) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '700' }}>Ups, algo falló</Text>
        <Text style={{ marginTop: 6, color: '#666' }}>
          {err?.message || 'Error desconocido'}
        </Text>
      </View>
    );
  }

  if (!items?.length) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '700' }}>No hay noticias aún</Text>
        <Text style={{ marginTop: 6, color: '#666' }}>
          Cuando cargues torneos o sorteos en /news, aparecerán acá.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      contentContainerStyle={{ paddingVertical: 8 }}
      keyExtractor={(it) => it.id}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.title}>{item.title}</Text>
          {!!item.summary && <Text style={styles.summary}>{item.summary}</Text>}
          {!!item.type && <Text style={styles.badge}>{item.type}</Text>}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginVertical: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  title: { fontSize: 16, fontWeight: '800', color: '#111' },
  summary: { marginTop: 6, color: '#333' },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0a7',
    color: '#0a7',
    fontWeight: '700',
    fontSize: 12,
  },
});
