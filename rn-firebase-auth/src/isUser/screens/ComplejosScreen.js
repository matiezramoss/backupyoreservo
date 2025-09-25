import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { subscribeComplejos } from '../../services/complejos';
import ComplexCard from '../components/ComplexCard';

function normalize(s) {
  if (typeof s !== 'string') return '';
  // trim + colapsa espacios múltiples + lowercase
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

export default function ComplejosScreen({ navigation, route }) {
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr]       = useState(null);

  // búsqueda
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  // Suscripción a Firestore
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

  // Header: SIN lupa cuando está cerrado; con "X" cuando está abierto.
  // El título muestra el TextInput cuando está abierto (mismo comportamiento del snippet que pasaste).
  useEffect(() => {
    navigation.setOptions({
      headerLeft: () =>
        searchOpen ? (
          <TouchableOpacity
            onPress={() => setSearchOpen(false)}
            style={{ paddingHorizontal: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar búsqueda"
          >
            <Ionicons name="close" size={22} color="#111" />
          </TouchableOpacity>
        ) : null,
      headerTitle: () =>
        searchOpen ? (
          <TextInput
            autoFocus
            placeholder="Buscar por nombre…"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            style={[styles.searchInput, { marginBottom: 10 }]}
            clearButtonMode="while-editing"
          />
        ) : (
          <Text style={styles.headerTitle}>Complejos</Text>
        ),
    });
  }, [navigation, searchOpen, query]);

  // Permitir que el MENÚ abra el buscador:
  // acepta openSearch true / number / string para re-disparar múltiples veces
  useEffect(() => {
    const token = route?.params?.openSearch;
    if (token !== undefined && token !== null) {
      // limpiamos el flag para que no quede persistente
      navigation.setParams({ openSearch: undefined });
      setQuery('');
      setSearchOpen(true);
    }
  }, [route?.params?.openSearch, navigation]);

  // Al cerrar el buscador, limpiar el filtro para ver todos los complejos
  useEffect(() => {
    if (!searchOpen && query) setQuery('');
  }, [searchOpen]);

  // Filtrado por nombre (normalizado)
  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return items;
    return items.filter((it) => normalize(it?.name).includes(q));
  }, [items, query]);

  if (loading) {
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

  if (!filtered.length) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: '700' }}>Sin resultados</Text>
        <Text style={{ marginTop: 6, color: '#666' }}>
          {query ? 'No hay complejos con ese nombre.' : 'Todavía no hay complejos cargados.'}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingVertical: 8 }}
      renderItem={({ item }) => <ComplexCard item={item} />}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  searchInput: {
    width: 220,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
});
