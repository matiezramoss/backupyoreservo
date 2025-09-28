import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { signOut } from 'firebase/auth';

const ACCENT = '#0a7';
const pad2 = (n) => String(n).padStart(2, '0');
const dateToISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  return `${pad2(Number(m[1]))}:${m[2]}`;
};

export default function AdminReservasListaScreen({ route }) {
  const navigation = useNavigation();
  const { complexId, scope = 'today' } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [reservas, setReservas] = useState([]);

  // Header: back seguro + salir
  useEffect(() => {
    const safeBack = () => {
      const state = navigation.getState();
      const canBack = navigation.canGoBack() && state?.index > 0;
      if (canBack) navigation.goBack();
      else navigation.navigate('AdminHome');
    };
    navigation.setOptions({
      title: scope === 'future' ? 'Próximas reservas' : 'Registro del día',
      headerLeft: () => (
        <TouchableOpacity onPress={safeBack}>
          <Text style={{ color: ACCENT, fontWeight: '800' }}>{'‹  Panel'}</Text>
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            try { await signOut(auth); } catch (e) {
              Alert.alert('No pudimos salir', e?.message || 'Intentá de nuevo');
            }
          }}
        >
          <Text style={{ fontWeight: '800' }}>Salir</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, scope]);

  useEffect(() => {
    if (!complexId) { setLoading(false); return; }

    const hoy = new Date();
    const hoyISO = dateToISO(hoy);
    const mañanaISO = dateToISO(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1));

    let qref;
    if (scope === 'future') {
      // Desde mañana en adelante
      qref = query(
        collection(db, 'complejos', complexId, 'reservas'),
        where('fecha', '>', mañanaISO),
        orderBy('fecha', 'asc'),
        orderBy('hora', 'asc')
      );
    } else {
      // Solo hoy
      qref = query(
        collection(db, 'complejos', complexId, 'reservas'),
        where('fecha', '==', hoyISO),
        orderBy('hora', 'asc')
      );
    }

    const unsub = onSnapshot(qref, (sn) => {
      const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      setReservas(arr);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });
    return unsub;
  }, [complexId, scope]);

  return (
    <View style={{ flex: 1, padding: 12 }}>
      {loading ? (
        <View style={{ marginTop: 16, alignItems: 'center' }}>
          <ActivityIndicator /><Text style={{ marginTop: 8 }}>Cargando…</Text>
        </View>
      ) : (
        <FlatList
          data={reservas}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ paddingVertical: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => {
            const [yyyy, mm, dd] = String(item.fecha).split('-');
            const dm = `${dd}/${mm}`;
            const hora = normalizeHora(item.hora);
            const tipo = item.tipo;
            const nombre = item.fullName || item.nombre || item.displayName || 'Sin nombre';
            const tel = item.telefono || item.phone || '';
            return (
              <View style={s.reservaCard}>
                <View style={{ width: 64, alignItems: 'center' }}>
                  <Text style={s.hora}>{hora}</Text>
                  <Text style={s.fechaSm}>{dm}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.titleLine}>
                    <Text style={{ fontWeight: '900' }}>Cancha de {tipo}</Text>
                  </Text>
                    <Text>Reservado por: {nombre}</Text>
                  {!!tel && <Text style={s.muted}>Contacto: {tel}</Text>}
                </View>
                <View style={[s.badge, { backgroundColor: '#e6f6ec' }]}>
                  <Text style={[s.badgeTxt, { color: ACCENT }]}>{item.estado || 'confirmada'}</Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={{ color: '#666', textAlign: 'center', marginTop: 12 }}>
              {scope === 'future' ? 'No hay próximas reservas.' : 'Sin reservas hoy.'}
            </Text>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  reservaCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', padding: 12 },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111' },
  muted: { color: '#666', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeTxt: { fontWeight: '900' },
});
