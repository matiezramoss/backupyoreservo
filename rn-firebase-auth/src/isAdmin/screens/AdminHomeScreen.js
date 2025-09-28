import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { collection, onSnapshot, query, where, getDocs, limit, getDoc, doc, orderBy } from 'firebase/firestore';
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
const toDateTime = (fechaISO, horaHHMM) => {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const [hh, mm] = normalizeHora(horaHHMM).split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
};

export default function AdminHomeScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  const [loading, setLoading] = useState(true);
  const [resolviendoCX, setResolviendoCX] = useState(false);
  const [reservasHoy, setReservasHoy] = useState([]);
  const [countFuturas, setCountFuturas] = useState(0);

  const [complexId, setComplexId] = useState(route?.params?.complexId || null);

  // Header: botón “Salir”
  useEffect(() => {
    navigation.setOptions({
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
  }, [navigation]);

  // Si llega complexId por params luego de montar
  useEffect(() => {
    if (route?.params?.complexId && route.params.complexId !== complexId) {
      setComplexId(route.params.complexId);
    }
  }, [route?.params?.complexId]);

  // Resolver complexId (admin u owner)
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (complexId || !uid) return;

    (async () => {
      try {
        setResolviendoCX(true);
        const qAdmin = query(collection(db, 'complejos'), where('adminUids', 'array-contains', uid), limit(1));
        const snapAdmin = await getDocs(qAdmin);
        if (!snapAdmin.empty) { setComplexId(snapAdmin.docs[0].id); return; }

        const qFirst = query(collection(db, 'complejos'), limit(1));
        const snapFirst = await getDocs(qFirst);
        if (!snapFirst.empty) { setComplexId(snapFirst.docs[0].id); return; }

        Alert.alert('Sin complejo', 'Tu usuario no está asociado a ningún complejo.');
      } catch (e) {
        console.error('resolver complexId', e);
        Alert.alert('Error', e?.message || 'No se pudo asociar tu complejo.');
      } finally {
        setResolviendoCX(false);
      }
    })();
  }, [complexId]);

  // Escuchar reservas de HOY
  useEffect(() => {
    if (!complexId) { setLoading(false); return; }
    const hoy = dateToISO(new Date());
    const qref = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '==', hoy),
      orderBy('hora', 'asc')
    );
    const unsub = onSnapshot(qref, (sn) => {
      const arr = sn.docs.map(d => ({ id: d.id, ...d.data() }));
      setReservasHoy(arr);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoading(false);
    });
    return unsub;
  }, [complexId]);

  // Escuchar **conteo** de reservas FUTURAS (desde mañana)
  useEffect(() => {
    if (!complexId) return;
    const hoy = new Date();
    const mañana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
    const desdeISO = dateToISO(mañana);

    // Usamos orderBy para permitir paginar/contar si luego hiciera falta.
    const qref = query(
      collection(db, 'complejos', complexId, 'reservas'),
      where('fecha', '>', desdeISO),
      orderBy('fecha', 'asc'),
      orderBy('hora', 'asc')
    );

    const unsub = onSnapshot(qref, (sn) => {
      setCountFuturas(sn.size);
    }, (err) => {
      console.error('futuras', err);
    });
    return unsub;
  }, [complexId]);

  // Filtrar visibles (no vencidas) de hoy
  const visibles = useMemo(() => {
    const now = new Date();
    return reservasHoy.filter(r => now.getTime() < toDateTime(r.fecha, r.hora).getTime() + 60 * 60 * 1000)
      .sort((a, b) => normalizeHora(a.hora).localeCompare(normalizeHora(b.hora)));
  }, [reservasHoy]);

  const countHoy = reservasHoy.length;

  const goReservas = () => {
    if (!complexId) {
      Alert.alert('Sin complejo', 'Aún no asociamos tu complejo. Probá de nuevo en unos segundos.');
      return;
    }
    navigation.navigate('AdminReservas', {
      complexId,
      initialDateISO: dateToISO(new Date()),
    });
  };

  const goRegistro = () => {
    if (!complexId) {
      Alert.alert('Sin complejo', 'Aún no asociamos tu complejo. Probá de nuevo en unos segundos.');
      return;
    }
    navigation.navigate('AdminReservasLista', { complexId, scope: 'today' });
  };

  const goProximas = () => {
    if (!complexId) {
      Alert.alert('Sin complejo', 'Aún no asociamos tu complejo. Probá de nuevo en unos segundos.');
      return;
    }
    navigation.navigate('AdminReservasLista', { complexId, scope: 'future' });
  };

  return (
    <View style={{ flex: 1, padding: 12 }}>
      {/* <Text style={s.h1}>Panel admin</Text> */}

      {/* Tarjeta: Métricas y accesos */}
      <View style={s.card}>
        <Text style={s.cardTitle}>RESERVAS</Text>

        <View style={s.metricsRow}>
          <View style={s.metricBox}>
            <Text style={s.metricLabel}>Hoy</Text>
            <Text style={s.metricValue}>{countHoy}</Text>
          </View>
          <View style={s.metricBox}>
            <Text style={s.metricLabel}>Próximas</Text>
            <Text style={s.metricValue}>{countFuturas}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[s.btnPrimary, { marginBottom: 10 }, (!complexId || resolviendoCX) && { opacity: 0.5 }]}
          onPress={goReservas}
          disabled={!complexId || resolviendoCX}
        >
          <Text style={s.btnPrimaryTxt}>🟢 Reservas presenciales</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.btnSecondary, { marginBottom: 8 }, (!complexId || resolviendoCX) && { opacity: 0.5 }]}
          onPress={goRegistro}
          disabled={!complexId || resolviendoCX}
        >
          <Text style={s.btnSecondaryTxt}>📅  Ver reservas del día de hoy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.btnSecondaryDark, (!complexId || resolviendoCX) && { opacity: 0.5 }]}
          onPress={goProximas}
          disabled={!complexId || resolviendoCX}
        >
          <Text style={s.btnSecondaryTxt}>⏭️  Ver próximas reservas</Text>
        </TouchableOpacity>

        {resolviendoCX && (
          <Text style={{ marginTop: 8, color: '#666' }}>
            Asociando tu complejo…
          </Text>
        )}
      </View>

      {/* Lista rápida de las próximas de HOY (no vencidas) */}
      {loading ? (
        <View style={{ marginTop: 16, alignItems: 'center' }}>
          <ActivityIndicator /><Text style={{ marginTop: 8 }}>Cargando…</Text>
        </View>
      ) : (
        <FlatList
          data={visibles}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ paddingVertical: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => {
            const [yyyy, mm, dd] = String(item.fecha).split('-');
            const dm = `${dd}/${mm}`;
            const hora = normalizeHora(item.hora);
            const tipo = item.tipo;
            const nombre = item.nombre || item.fullName || 'Sin nombre';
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
                    <Text> — {nombre}</Text>
                  </Text>
                  {!!tel && <Text style={s.muted}>{tel}</Text>}
                </View>
                <View style={[s.badge, { backgroundColor: '#e6f6ec' }]}>
                  <Text style={[s.badgeTxt, { color: ACCENT }]}>{item.estado || 'confirmada'}</Text>
                </View>
              </View>
            );
          }}
          // ListEmptyComponent={
          //   <Text style={{ color: '#666', textAlign: 'center', marginTop: 12 }}>
          //     Sin reservas próximas para hoy.
          //   </Text>
          // }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 20, fontWeight: '900', marginBottom: 12 },

  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#eee', marginBottom: 12
  },
  cardTitle: { fontWeight: '800', marginBottom: 10 },

  metricsRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  metricBox: { flex: 1, backgroundColor: '#f7f8fa', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  metricLabel: { color: '#666', fontWeight: '700' },
  metricValue: { fontSize: 26, fontWeight: '900', color: '#111' },

  btnPrimary: {
    backgroundColor: ACCENT, paddingVertical: 12, borderRadius: 12, alignItems: 'center'
  },
  btnPrimaryTxt: { color: '#fff', fontWeight: '800' },

  btnSecondary: {
    backgroundColor: '#111', paddingVertical: 12, borderRadius: 12, alignItems: 'center'
  },
  btnSecondaryDark: {
    backgroundColor: '#222', paddingVertical: 12, borderRadius: 12, alignItems: 'center'
  },
  btnSecondaryTxt: { color: '#fff', fontWeight: '800' },

  reservaCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', padding: 12
  },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111' },
  muted: { color: '#666', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeTxt: { fontWeight: '900' },
});
