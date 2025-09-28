// src/isUser/screens/ComplejoDetalleScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  FlatList,
  ScrollView,
  Linking,
  TouchableOpacity,
} from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import Ionicons from '@expo/vector-icons/Ionicons';
import { db } from '../../services/firebase';

function FieldRow({ label, value, pill, pillColor }) {
  if (value == null || value === '') return null;
  if (pill) {
    return (
      <View style={styles.rowBetween}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={[styles.pill, pillColor && { borderColor: pillColor, color: pillColor }]}>
          {value}
        </Text>
      </View>
    );
  }
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{String(value)}</Text>
    </View>
  );
}

function ServiceChips({ servicios }) {
  if (!servicios) return null;
  const list = Array.isArray(servicios)
    ? servicios
    : typeof servicios === 'string'
      ? servicios.split(',').map(s => s.trim()).filter(Boolean)
      : [];
  if (!list.length) return null;

  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>Servicios</Text>
      <View style={styles.servicesWrap}>
        {list.map((s, i) => (
          <Text key={`${s}-${i}`} style={styles.serviceChip}>
            {s}
          </Text>
        ))}
      </View>
    </View>
  );
}

function SocialButtons({ redes = {}, website }) {
  const buttons = [];

  const open = (url) => {
    if (!url) return;
    const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    Linking.openURL(withScheme);
  };

  // website prioritario si viene del campo 'website'
  if (website) {
    buttons.push({
      icon: 'globe-outline',
      label: 'Sitio web',
      onPress: () => open(website),
      color: '#0a7',
    });
  } else if (redes.web) {
    buttons.push({
      icon: 'globe-outline',
      label: 'Sitio web',
      onPress: () => open(redes.web),
      color: '#0a7',
    });
  }

  if (redes.instagram) {
    const handle = String(redes.instagram).replace(/^@/, '');
    buttons.push({
      icon: 'logo-instagram',
      label: `@${handle}`,
      onPress: () => open(`https://instagram.com/${handle}`),
      color: '#d62976',
    });
  }
  if (redes.facebook) {
    buttons.push({
      icon: 'logo-facebook',
      label: 'Facebook',
      onPress: () => open(redes.facebook),
      color: '#1877F2',
    });
  }
  if (redes.tiktok) {
    const handle = String(redes.tiktok).replace(/^@/, '');
    buttons.push({
      icon: 'logo-tiktok',
      label: `@${handle}`,
      onPress: () => open(`https://www.tiktok.com/@${handle}`),
      color: '#111',
    });
  }
  if (redes.x || redes.twitter) {
    const handle = String(redes.x || redes.twitter).replace(/^@/, '');
    buttons.push({
      icon: 'logo-twitter',
      label: `@${handle}`,
      onPress: () => open(`https://x.com/${handle}`),
      color: '#111',
    });
  }

  if (!buttons.length) return null;

  return (
    <View style={{ marginTop: 12 }}>
      <Text style={styles.sectionTitle}>Redes</Text>
      <View style={styles.btnRowWrap}>
        {buttons.map((b, idx) => (
          <TouchableOpacity
            key={`${b.label}-${idx}`}
            onPress={b.onPress}
            style={[styles.socialBtn, { borderColor: b.color }]}
            activeOpacity={0.85}
          >
            <Ionicons name={b.icon} size={18} color={b.color} />
            <Text style={[styles.socialText, { color: b.color }]}>{b.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function ComplejoDetalleScreen({ route, navigation }) {
  const { complejoId } = route.params || {};
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!complejoId) return;
    const ref = doc(db, 'complejos', complejoId);
    const unsub = onSnapshot(
      ref,
      (snap) => setData({ id: snap.id, ...snap.data() }),
      (e) => setErr(e)
    );
    return unsub;
  }, [complejoId]);

  useEffect(() => {
    navigation.setOptions({
      title: data?.name ? data.name : 'Complejo',
    });
  }, [navigation, data?.name]);

  const tiposList = useMemo(() => {
    const t = data?.tipos;
    if (Array.isArray(t) && t.length) return t.map(String);
    if (data?.canchas && typeof data.canchas === 'object') {
      return Object.keys(data.canchas).filter((k) => Number.isFinite(Number(k)));
    }
    return [];
  }, [data]);

  const horariosByTipo = useMemo(() => {
    const hb = data?.horariosBase || {};
    const result = [];
    for (const k of Object.keys(hb)) {
      if (Array.isArray(hb[k]) && hb[k].length) {
        result.push({ tipo: k, horas: hb[k].slice().sort() });
      }
    }
    return result;
  }, [data]);

  if (!data && !err) {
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
        <Text style={{ marginTop: 6, color: '#666' }}>{String(err?.message || err)}</Text>
      </View>
    );
  }

  const imageUrl = data.photo || data.photoUrl || null;
  const website = data.website || data.web || null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
      {/* Banner / Foto */}
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.banner} resizeMode="cover" />
      ) : (
        <View style={[styles.banner, styles.bannerPlaceholder]}>
          <Ionicons name="image-outline" size={48} color="#bbb" />
        </View>
      )}

      {/* Card principal */}
      <View style={styles.card}>
        <Text style={styles.name}>{data.name || 'Sin nombre'}</Text>

        <FieldRow label="Dirección" value={data.address || '—'} />
        <FieldRow label="Teléfono" value={data.phone || '—'} />
        <FieldRow
          label="Precio de referencia"
          $ value={data.price || data.costo || data.precio || ''}
          pill
          pillColor="#0a7"
        />
        <FieldRow label="Sitio web" value={website || ''} />

        {!!website && (
          <TouchableOpacity
            onPress={() => Linking.openURL(/^https?:\/\//i.test(website) ? website : `https://${website}`)}
            style={styles.visitBtn}
            activeOpacity={0.85}
          >
            <Ionicons name="globe-outline" size={18} color="#0a7" />
            <Text style={styles.visitText}>Visitar web</Text>
          </TouchableOpacity>
        )}

        {/* Descripción */}
        {!!data.descripcion && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text style={styles.paragraph}>{String(data.descripcion)}</Text>
          </View>
        )}

        {/* Servicios */}
        <ServiceChips servicios={data.servicios} />

        {/* Reglamento */}
        {!!data.reglamento && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Reglamento</Text>
            <Text style={styles.paragraph}>{String(data.reglamento)}</Text>
          </View>
        )}

        {/* Redes sociales */}
        <SocialButtons redes={data.redes || {}} website={website} />

        {/* Tipos / Canchas */}
        {/* {!!tiposList.length && (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.sectionTitle}>Tipos de cancha</Text>
            <FlatList
              data={tiposList}
              keyExtractor={(t) => t}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
              renderItem={({ item }) => (
                <View style={styles.typeChip}>
                  <Text style={styles.typeChipText}>{item}</Text>
                  {!!(data.canchas && data.canchas[item]) && (
                    <Text style={styles.typeChipBadge}>{`x${data.canchas[item]}`}</Text>
                  )}
                </View>
              )}
            />
          </View>
        )} */}

        {/* Horarios base por tipo */}
        {!!horariosByTipo.length && (
          <View style={{ marginTop: 12 }}>
            {/* <Text style={styles.sectionTitle}>Horarios base</Text> */}
            {horariosByTipo.map((row) => (
              <View key={row.tipo} style={{ marginTop: 6 }}>
                <Text style={styles.subTitle}>{`Canchas de ${row.tipo}`}</Text>
                <View style={styles.horasWrap}>
                  {row.horas.map((h) => (
                    <Text key={`${row.tipo}-${h}`} style={styles.horaPill}>{h}</Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    backgroundColor: '#f0f0f0',
  },
  bannerPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  name: { fontSize: 20, fontWeight: '900', color: '#111' },

  fieldLabel: { fontSize: 12, color: '#666', fontWeight: '700' },
  fieldValue: { fontSize: 14, color: '#111', marginTop: 2 },
  rowBetween: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8,
  },
  pill: {
    borderWidth: 1, borderColor: '#0a7', color: '#0a7',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, fontWeight: '800', fontSize: 12,
  },

  visitBtn: {
    marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10, borderWidth: 1, borderColor: '#0a7',
  },
  visitText: { color: '#0a7', fontWeight: '800' },

  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  subTitle: { fontSize: 14, fontWeight: '800', marginTop: 4, color: '#333' },

  paragraph: { marginTop: 6, color: '#333', lineHeight: 20 },

  servicesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  serviceChip: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
    backgroundColor: '#f5f5f5', color: '#333', fontWeight: '700',
  },

  btnRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  socialBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1,
  },
  socialText: { fontWeight: '800' },

  horasWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  horaPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#f5f5f5', fontWeight: '700', color: '#333' },

  typeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff',
    borderRadius: 14, borderWidth: 1, borderColor: '#ddd',
  },
  typeChipText: { fontWeight: '900', color: '#111' },
  typeChipBadge: { fontWeight: '900', color: '#0a7' },
});
