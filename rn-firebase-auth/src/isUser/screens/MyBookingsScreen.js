// src/user/screens/MyBookingsScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { auth } from '../../services/firebase';
import { listenMisReservas, cancelarReserva, ESTADOS_ACTIVOS } from '../../services/reservas';

const pad2 = (n) => String(n).padStart(2, '0');
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  return `${pad2(+m[1])}:${m[2]}`;
};
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export default function MyBookingsScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [arr, setArr] = useState([]);

  useEffect(() => {
    navigation.setOptions({ title: 'Mis reservas' });
  }, [navigation]);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const off = listenMisReservas({
      userId: uid,
      onData: (rows) => { setArr(rows); setLoading(false); },
      onError: () => setLoading(false),
    });
    return () => { try { off(); } catch {} };
  }, []);

  const { futuras, pasadas } = useMemo(() => {
    const hoy = todayISO();
    const hhmm = nowHHMM();
    const sorted = [...arr].sort((a,b)=>{
      const ak = `${a.fecha}|${normalizeHora(a.hora)}`;
      const bk = `${b.fecha}|${normalizeHora(b.hora)}`;
      return ak.localeCompare(bk);
    });
    const fu = [];
    const pa = [];
    for (const r of sorted) {
      // “Futuras”: fecha > hoy, o fecha == hoy y hora > ahora. Solo activas.
      const activa = ESTADOS_ACTIVOS.includes(r.estado);
      if (r.fecha > hoy || (r.fecha === hoy && normalizeHora(r.hora) > hhmm)) {
        if (activa) fu.push(r);
      } else {
        pa.push(r);
      }
    }
    return { futuras: fu, pasadas: pa };
  }, [arr]);

  const askCancel = (it) => {
    // OJO: según tu política, podrías permitir cancelar solo si falta X tiempo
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
              await cancelarReserva({ complejoId: it.complejoId, reservaId: it.id });
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator />
        <Text style={s.muted}>Cargando…</Text>
      </View>
    );
  }

  return (
    <FlatList
      ListHeaderComponent={
        <View style={{ padding: 16, gap: 16 }}>
          <Section title={`Próximas (${futuras.length})`} />
          {futuras.length === 0 ? (
            <Text style={[s.muted, { marginTop: -10 }]}>No tenés reservas próximas.</Text>
          ) : null}
        </View>
      }
      data={[...futuras, ...pasadas]}
      keyExtractor={(it) => it.id}
      renderItem={({ item, index }) => {
        const isFut = futuras.find((x) => x.id === item.id);
        return (
          <View style={{ paddingHorizontal: 16 }}>
            {/* Separador de secciones al entrar a pasadas */}
            {index === futuras.length && pasadas.length > 0 ? (
              <View style={{ marginTop: 12, marginBottom: 8 }}>
                <Section title={`Historial (${pasadas.length})`} />
              </View>
            ) : null}

            <Card
              it={item}
              canCancel={!!isFut && ESTADOS_ACTIVOS.includes(item.estado)}
              onCancel={() => askCancel(item)}
            />
          </View>
        );
      }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListEmptyComponent={<Text style={[s.muted, { padding: 16 }]}>Sin reservas.</Text>}
      contentContainerStyle={{ paddingBottom: 20 }}
    />
  );
}

function Section({ title }) {
  return (
    <View style={s.row}>
      <Text style={s.h2}>{title}</Text>
    </View>
  );
}

function Card({ it, canCancel, onCancel }) {
  const [yyyy, mm, dd] = String(it.fecha || '').split('-');
  const dm = `${dd}/${mm}`;
  const hora = normalizeHora(it.hora);
  const tipo = it.tipo;
  const estado = (it.estado || '').toUpperCase();
  const nombreComplejo = it.complejoName || it.complejoId || 'Complejo';

  const name = it.fullName || it.nombre || it.displayName || '';
  const phone = it.telefono || it.phone || '';
  const email = it.email || '';

  return (
    <View style={s.card}>
      <View style={{ width: 72, alignItems: 'center' }}>
        <Text style={s.hora}>{hora}</Text>
        <Text style={s.fechaSm}>{dm}</Text>
      </View>

      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={s.titleLine}>{nombreComplejo} — F{tipo}</Text>
        {!!name && <Text style={s.muted}>{name}</Text>}
        {!!phone && <Text style={s.muted}>{phone}</Text>}
        {!!email && <Text style={s.muted}>{email}</Text>}
      </View>

      <View style={s.rightCol}>
        <View style={[s.badge, s.badgeDefault]}>
          <Text style={s.badgeTxt}>{estado}</Text>
        </View>

        {canCancel && (
          <TouchableOpacity style={s.btnCancel} onPress={onCancel}>
            <Text style={s.btnCancelTxt}>Cancelar</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h2: { fontWeight: '800', fontSize: 18 },
  muted: { color: '#666' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },

  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 12,
  },
  hora: { fontWeight: '900', color: '#111', fontSize: 16 },
  fechaSm: { color: '#888', fontSize: 12, fontWeight: '800' },
  titleLine: { color: '#111', fontSize: 14 },

  rightCol: { alignItems: 'flex-end', gap: 8, width: 128 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-end' },
  badgeDefault: { backgroundColor: '#eef' },
  badgeTxt: { fontWeight: '900', color: '#111' },

  btnCancel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#f1c', backgroundColor: '#fee' },
  btnCancelTxt: { color: '#b00', fontWeight: '800' },
});
