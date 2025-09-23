// src/isUser/screens/DisponibilidadScreen.js
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import FormTextInput from '../../components/FormTextInput';
import PrimaryButton from '../../components/PrimaryButton';
import { fetchComplejosActivos } from '../../services/complejos';

const TIPO_OPCIONES = [5, 6, 7, 11];

export default function DisponibilidadScreen() {
  const [tipo, setTipo] = useState(null);            // 5 | 6 | 7 | 11
  const [hora, setHora] = useState('');              // "20:30"
  const [loading, setLoading] = useState(false);
  const [resultados, setResultados] = useState([]);
  const [err, setErr] = useState(null);

  const puedeBuscar = useMemo(() => !!tipo, [tipo]);

  const buscar = async () => {
    try {
      setErr(null);
      setLoading(true);

      const rows = await fetchComplejosActivos();

      // Filtrar por tipo elegido
      const filtrados = rows
        .filter((c) => Array.isArray(c.tipos) && c.tipos.includes(tipo))
        .map((c) => {
          // cantidad de canchas disponibles “teóricas” del tipo
          // (por ahora no descontamos reservas; eso vendrá con la colección de bookings)
          const totalDeEseTipo =
            (c.canchas && typeof c.canchas[tipo] === 'number' ? c.canchas[tipo] : 0) ||
            // fallback si no hay map `canchas` pero sí aparece el tipo
            (c.tipos.includes(tipo) ? 1 : 0);

          return {
            id: c.id,
            name: c.name || 'Sin nombre',
            address: c.address || '—',
            phone: c.phone || '',
            photoUrl: c.photoUrl || '',
            total: totalDeEseTipo,
          };
        })
        // Orden simple: primero los que tienen más canchas de ese tipo
        .sort((a, b) => b.total - a.total);

      setResultados(filtrados);
    } catch (e) {
      setErr(e);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
      <View style={{ height: 6 }} />
      <Text style={styles.badge}>
        {item.total > 0 ? `${item.total} cancha(s) de ${tipo}` : `Sin canchas de ${tipo}`}
      </Text>
      {!!hora && <Text style={styles.hora}>Consulta para: {hora} hs</Text>}
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={styles.title}>Buscar disponibilidad</Text>

      {/* Selector de tipo */}
      <Text style={styles.label}>Tipo de cancha</Text>
      <View style={styles.row}>
        {TIPO_OPCIONES.map((t) => {
          const active = tipo === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setTipo(t)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Hora deseada */}
      <FormTextInput
        label="Horario (HH:MM)"
        value={hora}
        onChangeText={setHora}
        placeholder="Ej: 20:30"
        keyboardType="numbers-and-punctuation"
        autoCapitalize="none"
      />

      <PrimaryButton
        title={loading ? 'Buscando…' : 'Buscar'}
        onPress={buscar}
        disabled={!puedeBuscar || loading}
        style={{ marginTop: 8 }}
      />

      {/* Errores */}
      {!!err && (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#B00020', textAlign: 'center' }}>
            {String(err?.message || err)}
          </Text>
        </View>
      )}

      {/* Resultados */}
      {resultados.length === 0 && !loading ? (
        <View style={styles.centerMsg}>
          <Text style={{ color: '#666', textAlign: 'center' }}>
            {puedeBuscar ? 'Sin resultados para tu búsqueda.' : 'Elegí un tipo y tocá “Buscar”.'}
          </Text>
        </View>
      ) : (
        <FlatList
          style={{ marginTop: 12 }}
          data={resultados}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  label: { fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  chipActive: {
    backgroundColor: '#0a7',
    borderColor: '#0a7',
  },
  chipText: { fontWeight: '700', color: '#333' },
  chipTextActive: { color: '#fff' },

  centerMsg: { alignItems: 'center', justifyContent: 'center', marginTop: 16 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  name: { fontWeight: '800', marginBottom: 4 },
  addr: { color: '#555' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eefaf5',
    color: '#0a7',
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  hora: { marginTop: 6, color: '#666' },
});
