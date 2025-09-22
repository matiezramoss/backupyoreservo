// src/isUser/screens/ComplejosScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { subscribeComplejos } from '../../services/complejos';
import ComplexCard from '../components/ComplexCard';

export default function ComplejosScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const unsub = subscribeComplejos(
      (rows) => {
        setItems(rows);
        setLoading(false);
      },
      (e) => {
        setErr(e);
        setLoading(false);
      }
    );

    return unsub;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (err) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ textAlign: 'center', color: '#444' }}>
          Ups, algo falló{'\n'}
          {String(err?.message || err || '')}
        </Text>
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#666' }}>Sin complejos{'\n'}Todavía no hay complejos cargados.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(it) => it.id}
      renderItem={({ item }) => <ComplexCard item={item} />}
      contentContainerStyle={{ paddingVertical: 8 }}
    />
  );
}
