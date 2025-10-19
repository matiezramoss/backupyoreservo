// src/isCheck/CheckNavigator.js
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthProvider';
import { auth, db } from '../services/firebase';

const Stack = createNativeStackNavigator();

const badgeColor = (estado) =>
  estado === 'approved' ? '#A7E6B5' :
  estado === 'rejected' ? '#F4A7A7' :
  '#F5D565';

const money = (n) => {
  const x = Number(n || 0);
  try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
  catch { return `$${x}`; }
};

/* =========================
   LISTA (Home del revisor)
   ========================= */
function CheckHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Botón "Salir" en el header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            try { await signOut(auth); } catch (e) { Alert.alert('Cerrar sesión', String(e?.message || e)); }
          }}
          style={{ paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#c00', fontWeight: '800' }}>Salir</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    (async () => {
      try {
        // pendientes (arriba) + últimos revisados
        const q1 = query(
          collection(db, 'checks'),
          where('estado', '==', 'pending'),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const q2 = query(
          collection(db, 'checks'),
          where('estado', 'in', ['approved', 'rejected']),
          orderBy('createdAt', 'desc'),
          limit(50)
        );

        const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);
        const a = s1.docs.map(d => ({ id: d.id, ...d.data() }));
        const b = s2.docs.map(d => ({ id: d.id, ...d.data() }));
        setItems([...a, ...b]);
      } catch (e) {
        Alert.alert('Error', String(e?.message || e));
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.uid]);

  const renderItem = ({ item }) => {
    const estado = String(item?.estado || 'pending');
    return (
      <Pressable
        onPress={() => navigation.navigate('CheckDetail', { id: item.id })}
        style={[styles.card, { borderLeftWidth: 6, borderLeftColor: badgeColor(estado) }]}
      >
        <Text style={styles.title}>
          {item?.complejoName || 'Complejo'} · {item?.fecha} {item?.hora}
        </Text>
        <Text style={styles.line}>Usuario: {item?.createdByName || '—'}</Text>
        <Text style={styles.line}>WhatsApp: {item?.createdByPhone || '—'}</Text>
        <Text style={styles.line}>A transferir: {money(item?.monto)}</Text>
        <View style={[styles.badge, { backgroundColor: badgeColor(estado) }]}>
          <Text style={styles.badgeTxt}>
            {estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
      <FlatList
        data={items}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={<Text>No hay solicitudes.</Text>}
      />
    </View>
  );
}

/* =========================
   DETALLE (con defensa de route)
   ========================= */
function CheckDetailScreen({ route = { params: {} }, navigation }) {
  const { user } = useAuth();
  const id = route?.params?.id ?? null;

  const [loading, setLoading] = useState(true);
  const [it, setIt] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    const ref = doc(db, 'checks', id);
    // escucho en tiempo real
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) setIt({ id: snap.id, ...snap.data() });
      setLoading(false);
    }, (err) => {
      setLoading(false);
      Alert.alert('Error', String(err?.message || err));
    });
    return unsub;
  }, [id]);

  const approve = async () => {
    if (!it) return;
    if (String(it.estado) !== 'pending') {
      Alert.alert('Aviso', 'Esta solicitud ya no está pendiente.');
      return;
    }
    if (!it.complejoId || !it.fecha || !it.hora || !it.tipo || !it.userId) {
      Alert.alert('Faltan datos', 'La solicitud no tiene campos mínimos para generar la reserva.');
      return;
    }

    setBusy(true);
    try {
      // 1) Crear la reserva confirmada en el complejo
      await addDoc(collection(db, 'complejos', String(it.complejoId), 'reservas'), {
        key: `${it.fecha}|${it.tipo}|${it.hora}`,
        fecha: String(it.fecha),
        hora: String(it.hora),
        tipo: isNaN(Number(it.tipo)) ? String(it.tipo) : Number(it.tipo),
        userId: String(it.userId),

        // datos del usuario (para que se vea bien en Owner/Admin/User)
        displayName: it.createdByName || it.userName || it.displayName || '',
        telefono: it.createdByPhone || it.userPhone || '',
        email: it.createdByEmail || it.userEmail || '',

        // datos del complejo (opcionales)
        complejoNombre: it.complejoName || '',
        price: it.price || null,
        priceNum: it.priceNum || null,

        // estado / auditoría
        estado: 'confirmada',
        createdAt: serverTimestamp(),
        createdBy: user?.uid || 'check',
        channel: 'check',
        updatedAt: serverTimestamp(),
      });

      // 2) Marcar el check como aprobado
      await updateDoc(doc(db, 'checks', id), {
        estado: 'approved',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });

      Alert.alert('OK', 'Reserva creada y solicitud aprobada.');
      navigation.goBack();
    } catch (e) {
      // Este es el caso típico si faltó permitir a isCheck crear la reserva en reglas
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!it) return;
    if (String(it.estado) !== 'pending') {
      Alert.alert('Aviso', 'Esta solicitud ya no está pendiente.');
      return;
    }
    setBusy(true);
    try {
      await updateDoc(doc(db, 'checks', id), {
        estado: 'rejected',
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.uid || 'check',
      });
      Alert.alert('OK', 'Solicitud rechazada.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  if (!id) {
    return (
      <View style={styles.center}>
        <Text>Sin parámetro de solicitud.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.btn, { marginTop: 12 }]}>
          <Text style={styles.btnTxt}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8 }}>Cargando…</Text>
      </View>
    );
  }

  if (!it) {
    return (
      <View style={styles.center}>
        <Text>No encontrada</Text>
      </View>
    );
  }

  const estado = String(it?.estado || 'pending');
  const color = badgeColor(estado);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
      <View style={[styles.badge, { backgroundColor: color, alignSelf: 'flex-start' }]}>
        <Text style={styles.badgeTxt}>
          {estado === 'pending' ? 'PENDIENTE' : estado === 'approved' ? 'APROBADA' : 'RECHAZADA'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h}>Reserva</Text>
        <Text style={styles.line}>Complejo: {it?.complejoName || '—'}</Text>
        <Text style={styles.line}>Dirección: {it?.address || '—'}</Text>
        <Text style={styles.line}>Fecha: {it?.fecha || '—'} · Hora: {it?.hora || '—'}</Text>
        <Text style={styles.line}>Tipo: F{it?.tipo ?? '—'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h}>Importes</Text>
        <Text style={styles.line}>Total cancha: {money(it?.breakdown?.totalCancha)}</Text>
        <Text style={styles.line}>
          {it?.breakdown?.modalidad === 'full'
            ? 'Total'
            : `Seña ${it?.breakdown?.deposito_pct || 20}%`}: {money(it?.breakdown?.base)}
        </Text>
        <Text style={styles.line}>Comisión {it?.breakdown?.comision_pct || 8}%: {money(it?.breakdown?.comision)}</Text>
        <Text style={[styles.line, { fontWeight: '900' }]}>A transferir: {money(it?.monto)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h}>Usuario</Text>
        <Text style={styles.line}>Nombre: {it?.createdByName || it?.userName || '—'}</Text>
        <Text style={styles.line}>Email: {it?.createdByEmail || it?.userEmail || '—'}</Text>
        <Text style={styles.line}>WhatsApp: {it?.createdByPhone || it?.userPhone || '—'}</Text>
        {!!it?.notes && <Text style={styles.line}>Nota: {it?.notes}</Text>}
      </View>

      {estado === 'pending' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={approve}
            disabled={busy}
            style={[styles.btn, { backgroundColor: '#0a7', opacity: busy ? 0.6 : 1 }]}
          >
            <Text style={styles.btnTxt}>Aceptar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={reject}
            disabled={busy}
            style={[styles.btn, { backgroundColor: '#b00020', opacity: busy ? 0.6 : 1 }]}
          >
            <Text style={styles.btnTxt}>Rechazar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={{ color: '#666', marginTop: 8, fontWeight: '700' }}>
          Esta solicitud ya no está pendiente; los botones se ocultaron.
        </Text>
      )}
    </ScrollView>
  );
}

/* =========================
   NAVEGADOR
   ========================= */
export default function CheckNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="CheckHome"
        component={CheckHomeScreen}
        options={{ title: 'Solicitudes (Check)' }}
      />
      <Stack.Screen
        name="CheckDetail"
        component={CheckDetailScreen}
        options={{ title: 'Detalle de solicitud' }}
      />
    </Stack.Navigator>
  );
}

/* =========================
   STYLES
   ========================= */
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  title: { fontWeight: '900', marginBottom: 4, color: '#111' },
  line: { color: '#333', marginBottom: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginBottom: 10 },
  badgeTxt: { fontWeight: '900', color: '#222', fontSize: 12 },
  h: { fontWeight: '900', marginBottom: 8, color: '#111' },
  btn: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#0a7' },
  btnTxt: { color: '#fff', fontWeight: '900' },
});
