// src/isAdmin/screens/AdminReservasSiguientesScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  listenReservasSiguientes,
  cancelarReservaAdmin,
  resolveAdminComplexId,
} from '../services/adminBookings';

const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  return `${pad2(Number(m[1]))}:${m[2]}`;
};

export default function AdminReservasSiguientesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const complexIdParam = route.params?.complexId || null;

  const [complexId, setComplexId] = useState(complexIdParam);
  const [resolving, setResolving] = useState(!complexIdParam);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);

  useEffect(() => {
    navigation.setOptions({ title: 'Reservas siguientes' });
  }, [navigation]);

  // Resolver complexId si no vino en params
  useEffect(() => {
    if (complexId) return;
    let alive = true;
    (async () => {
      setResolving(true);
      const id = await resolveAdminComplexId();
      if (alive) {
        setComplexId(id);
        setResolving(false);
      }
    })();
    return () => { alive = false; };
  }, [complexId]);

  // Listener FUTURAS
  useEffect(() => {
    if (!complexId) return;
    setLoading(true);
    const unsub = listenReservasSiguientes({
      complejoId: complexId,
      onChange: (arr) => {
        setItems(arr);
        setLoading(false);
      },
    });
    return () => { try { unsub(); } catch {} };
  }, [complexId]);

  const itemsOrdenados = useMemo(() => {
    const arr = [...items];
    arr.sort((a, b) => {
      if (a.fecha !== b.fecha) return String(a.fecha).localeCompare(String(b.fecha));
      return String(normalizeHora(a.hora)).localeCompare(String(normalizeHora(b.hora)));
    });
    return arr;
  }, [items]);

  const onCancel = (it) => {
    Alert.alert(
      'Cancelar reserva',
      `¿Cancelar ${it.fecha} ${normalizeHora(it.hora)} (F${it.tipo})?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelarReservaAdmin({ complejoId: complexId, reservaId: it.id });
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            }
          },
        },
      ]
    );
  };

  if (resolving) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={s.muted}>Cargando complejo…</Text>
      </View>
    );
  }

  if (!complexId) {
    return (
      <View style={s.center}>
        <Text style={s.error}>Este usuario no administra ningún complejo.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={s.muted}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <FlatList
        data={itemsOrdenados}
        keyExtractor={(it) => it.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const [yyyy, mm, dd] = String(item.fecha || '').split('-');
          const dm = `${dd}/${mm}`;
          const hora = normalizeHora(item.hora);
          const tipo = item.tipo;
          const nombre = item.fullName || item.nombre || item.displayName || 'Sin nombre';
          const tel = item.telefono || item.phone || '';
          const estado = (item.estado || '').toUpperCase();
          const cancelada = item.estado === 'cancelada';

          return (
            <View style={s.card}>
              <View style={{ width: 64, alignItems: 'center' }}>
                <Text style={s.hora}>{hora}</Text>
                <Text style={s.fechaSm}>{dm}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.title}>F{tipo} — {nombre}</Text>
                {tel ? <Text style={s.muted}>{tel}</Text> : null}
                <Text style={[s.badge, cancelada ? s.badgeCancel : s.badgeDefault]}>
                  {estado}
                </Text>
              </View>

              {!cancelada ? (
                <TouchableOpacity onPress={() => onCancel(item)} style={s.btnCancel}>
                  <Text style={s.btnCancelTxt}>Cancelar</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={<Text style={s.muted}>Sin reservas próximas.</Text>}
        contentContainerStyle={{ paddingVertical: 8 }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
  },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  title: { color: '#111' },
  muted: { color: '#666', marginTop: 2 },
  badge: { marginTop: 6, fontWeight: '900' },
  badgeDefault: { color: '#333' },
  badgeCancel: { color: '#b00' },

  btnCancel: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#f1c',
    backgroundColor: '#fee',
  },
  btnCancelTxt: { color: '#b00', fontWeight: '800' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  error: { color: '#b00', fontWeight: '800' },
});
