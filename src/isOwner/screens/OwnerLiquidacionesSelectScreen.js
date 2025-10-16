// src/isOwner/screens/OwnerLiquidacionesSelectScreen.js
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, db } from '../../services/firebase';

const safeText = (v) =>
  typeof v === 'string' || typeof v === 'number' ? String(v) : '';

const coordsToText = (obj) => {
  if (!obj || typeof obj !== 'object') return '';
  const lat = obj.latitude ?? obj.lat;
  const lng = obj.longitude ?? obj.lng ?? obj.lon;
  if (lat == null || lng == null) return '';
  return `${lat}, ${lng}`;
};

const addressTextOf = (c) => {
  // Priorizar strings directas
  const a =
    safeText(c?.direccion) ||
    safeText(c?.address) ||
    safeText(c?.ubicacionText) ||
    '';

  if (a) return a;

  // Intentar objetos conocidos
  const label =
    safeText(c?.address?.label) ||
    safeText(c?.address?.name) ||
    safeText(c?.address?.line) ||
    '';

  if (label) return label;

  // Como último recurso: coordenadas
  return coordsToText(c?.ubicacion || c?.coords || c?.location || {});
};

export default function OwnerLiquidacionesSelectScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [complejos, setComplejos] = useState([]);

  useEffect(() => {
    const fetchComplejos = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) throw new Error('Sin usuario activo.');
        const me = await getDoc(doc(db, 'users', uid));
        if (!me.exists()) throw new Error('Usuario no encontrado.');
        const user = me.data();

        const ids = user.adminOf || [];
        if (!Array.isArray(ids) || ids.length === 0) throw new Error('Sin complejos asignados.');

        const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'complejos', String(id)))));
        const comps = snaps
          .filter((s) => s.exists())
          .map((s) => ({ id: s.id, ...s.data() }));

        setComplejos(comps);
      } catch (err) {
        console.log(err);
        setComplejos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchComplejos();
  }, []);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#0a7" />
        <Text style={s.muted}>Cargando complejos…</Text>
      </View>
    );
  }

  if (complejos.length === 0) {
    return (
      <View style={s.center}>
        <Text style={s.err}>No tenés complejos asignados.</Text>
      </View>
    );
  }

  return (
    <View style={s.wrap}>
      <Text style={s.h1}>Tus complejos</Text>
      <FlatList
        data={complejos}
        keyExtractor={(c) => String(c.id)}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => {
          const nombre = safeText(item.name) || safeText(item.nombre) || 'Complejo sin nombre';
          const addr = addressTextOf(item);

          return (
            <TouchableOpacity
              style={s.card}
              activeOpacity={0.8}
              // 👇 único cambio: navega al listado por día
              onPress={() => navigation.navigate('OwnerLiquidacionesListByDay', { complexId: item.id })}
            >
              <Text style={s.name}>{nombre}</Text>
              <Text style={s.sub}>ID: {String(item.id)}</Text>
              {!!addr && <Text style={s.sub}>{addr}</Text>}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  h1: { fontSize: 20, fontWeight: '900', color: '#111', marginBottom: 12 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
  },
  name: { fontSize: 16, fontWeight: '900', color: '#111', marginBottom: 4 },
  sub: { fontSize: 13, color: '#555' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#666' },
  err: { color: '#b00', fontWeight: '700' },
});
