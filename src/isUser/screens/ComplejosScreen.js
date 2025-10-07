// src/isUser/screens/ComplejosScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { subscribeComplejos } from '../../services/complejos';
import ComplexCard from '../components/ComplexCard';

function normalize(s) {
  if (typeof s !== 'string') return '';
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

  // Header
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
            style={styles.searchInput}
            clearButtonMode="while-editing"
          />
        ) : (
          <Text style={styles.headerTitle}>Complejos</Text>
        ),
    });
  }, [navigation, searchOpen, query]);

  // Abrir buscador desde menú
  useEffect(() => {
    const token = route?.params?.openSearch;
    if (token !== undefined && token !== null) {
      navigation.setParams({ openSearch: undefined });
      setQuery('');
      setSearchOpen(true);
    }
  }, [route?.params?.openSearch, navigation]);

  // Al cerrar el buscador, limpiar filtro
  useEffect(() => {
    if (!searchOpen && query) setQuery('');
  }, [searchOpen]);

  // Filtrado
  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return items;
    return items.filter((it) => normalize(it?.name).includes(q));
  }, [items, query]);

  const Body = () => {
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
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 8 }}
        renderItem={({ item }) => (
          // ✅ La card se encarga de formatear el precio
          <ComplexCard item={item} />
        )}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <Body />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? -100 : -100,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  searchInput: {
    width: Platform.select({ ios: 240, android: 260 }),
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
});
