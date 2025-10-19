// src/isCheck/screens/CheckInboxScreen.js
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { subscribeChecks } from '../../services/checks';

export default function CheckInboxScreen({ navigation }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeChecks(
      (list) => { setRows(list); setLoading(false); },
      () => setLoading(false)
    );
    return unsub;
  }, []);

  const renderItem = ({ item }) => {
    const firstImg = Array.isArray(item.evidenciaUrls) && item.evidenciaUrls.length ? item.evidenciaUrls[0] : null;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('CheckDetail', { checkId: item.id })}
        activeOpacity={0.85}
      >
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.name || item.fullName || item.email || 'Sin nombre'}</Text>
            <Text style={styles.line}>Complejo: <Text style={styles.bold}>{item.complejoId}</Text></Text>
            <Text style={styles.line}>Fecha/Hora: {item.fecha} {item.hora} hs</Text>
            <Text style={styles.line}>Cancha: {String(item.tipo)}</Text>
            <Text style={styles.line}>Monto: <Text style={styles.bold}>${Number(item.monto||0).toLocaleString('es-AR')}</Text></Text>
            <Text style={[styles.badge, styles.pending]}>Pendiente</Text>
          </View>
          {firstImg ? (
            <Image source={{ uri: firstImg }} style={styles.thumb} />
          ) : null}
        </View>
      </TouchableOpacity>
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
    <FlatList
      data={rows}
      keyExtractor={(it) => it.id}
      contentContainerStyle={{ padding: 12 }}
      renderItem={renderItem}
      ListEmptyComponent={
        <View style={styles.center}>
          <Text style={{ fontWeight: '700' }}>No hay pendientes</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: '#eee'
  },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  line: { color: '#444', marginTop: 2 },
  bold: { fontWeight: '800' },
  badge: { marginTop: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, fontWeight: '800' },
  pending: { backgroundColor: '#FFF3CD', color: '#7F5F00' },
  thumb: { width: 64, height: 64, borderRadius: 8, marginLeft: 12, backgroundColor: '#f1f1f1' },
});
