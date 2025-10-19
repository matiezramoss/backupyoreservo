// src/isCheck/screens/CheckListScreen.js
import { signOut } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthProvider';
import { auth, db } from '../services/firebase';

function Badge({ text, color, bg }) {
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: bg }}>
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{text}</Text>
    </View>
  );
}

export default function CheckListScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [items, setItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Botón "Salir" en el header (para isCheck)
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            try {
              await signOut(auth);
            } catch (e) {
              Alert.alert('Cerrar sesión', String(e?.message || e));
            }
          }}
          style={{ paddingHorizontal: 12, paddingVertical: 6 }}
        >
          <Text style={{ color: '#c00', fontWeight: '800' }}>Salir</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    // listar todas, ordenadas por fecha de creación desc
    const q = query(
      collection(db, 'checks'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setItems(arr);
      },
      (err) => {
        // si aparece el error de índice, mostrará el link que ya creaste
        Alert.alert('Error', String(err?.message || err));
      }
    );
    return unsub;
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  }, []);

  const renderItem = ({ item }) => {
    const estado = String(item.estado || 'pending');
    const isPending = estado === 'pending';
    const isApproved = estado === 'approved';
    const isRejected = estado === 'rejected';

    const color =
      isApproved ? '#0a7' : isRejected ? '#b00020' : '#915f00';
    const bg =
      isApproved ? 'rgba(0,170,119,0.12)' :
      isRejected ? 'rgba(176,0,32,0.1)' :
      'rgba(145,95,0,0.12)';

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('CheckDetail', { id: item.id })}
        style={{
          backgroundColor: '#fff',
          marginHorizontal: 14,
          marginVertical: 8,
          padding: 14,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#eee',
          shadowColor: '#000',
          shadowOpacity: 0.05,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 16, flex: 1 }}>
            {item.userName || item.displayName || '—'}
          </Text>
          <Badge
            text={isApproved ? 'Aprobada' : isRejected ? 'Rechazada' : 'Pendiente'}
            color={color}
            bg={bg}
          />
        </View>

        <Text style={{ color: '#333', marginTop: 6 }}>
          {item.complejoName || item.complejoId || 'Complejo —'} • {item.tipo} • {item.fecha} • {item.hora}
        </Text>
        {!!item.monto && (
          <Text style={{ color: '#555', marginTop: 4 }}>
            Monto informado: ${Number(item.monto).toLocaleString('es-AR')}
          </Text>
        )}

        {isPending ? (
          <Text style={{ marginTop: 8, color: '#915f00', fontWeight: '700' }}>
            Esperando revisión
          </Text>
        ) : isApproved ? (
          <Text style={{ marginTop: 8, color: '#0a7', fontWeight: '700' }}>
            Aprobada
          </Text>
        ) : (
          <Text style={{ marginTop: 8, color: '#b00020', fontWeight: '700' }}>
            Rechazada
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f7f7f7' }}>
      {items.length === 0 ? (
        <View style={{ padding: 16 }}>
          <Text style={{ color: '#444' }}>No hay solicitudes.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
    </View>
  );
}
