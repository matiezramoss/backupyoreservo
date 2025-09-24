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

export default function ComplejosScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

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

  // Header con lupa + input al activarse
  useEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <TouchableOpacity
          onPress={() => setSearchOpen((v) => !v)}
          style={{ paddingHorizontal: 12 }}
          accessibilityRole="button"
          accessibilityLabel={searchOpen ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
        >
          <Ionicons name={searchOpen ? 'close' : 'search'} size={22} color="#111" />
        </TouchableOpacity>
      ),
      headerTitle: () =>
        searchOpen ? (
          <TextInput
            autoFocus
            placeholder="Buscar por nombre…"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            style={styles.searchInput}
            clearButtonMode="while-editing"
            marginBottom={10}
          />
        ) : (
          <Text style={styles.headerTitle}>Complejos</Text>
        ),
    });
  }, [navigation, searchOpen, query]);

  // 🔁 Al cerrar el buscador, limpiar el filtro para ver todos los complejos
  useEffect(() => {
    if (!searchOpen && query) setQuery('');
  }, [searchOpen]); // intencionalmente no dependemos de query

  // Filtrado por nombre (igual “normalizado”)
  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return items;
    return items.filter((it) => normalize(it?.name).includes(q));
    // return items.filter((it) => normalize(it?.name) === q);
    // 👉 si preferís "contiene", reemplazá por:
    // return items.filter((it) => normalize(it?.name).includes(q));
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
