// src/isOwner/CreateDocScreen.js
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { db } from '../services/firebase'; // ajustá el path si tu services está en otro lugar
import {
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

// Devuelve un string "limpio" o '' si no es string
const t = (v) => (typeof v === 'string' ? v.trim() : '');

// CSV → [number]
const parseCSVNumbers = (csv) => {
  const s = t(csv);
  if (!s) return [];
  return s
    .split(',')
    .map((x) => Number(String(x).trim()))
    .filter((n) => Number.isFinite(n));
};

// Parse seguro de JSON (devuelve fallback si falla)
const parseJSONSafe = (raw, fallback) => {
  const s = typeof raw === 'string' ? raw.trim() : raw;
  if (!s) return fallback;
  try {
    return typeof s === 'string' ? JSON.parse(s) : s;
  } catch {
    return fallback;
  }
};

// ¿Campos mínimos para habilitar "Crear"?
function canCreate(col, { news, user, cx }) {
  if (col === 'news') return !!t(news?.title);
  if (col === 'users') return !!t(user?.email);
  if (col === 'complejos') return !!t(cx?.name);
  return false;
}

// ─────────────────────────────────────────────────────────────

export default function CreateDocScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  // params esperados: { collection: 'news'|'users'|'complejos', initial?: {...} }
  const col = route?.params?.collection || 'news';
  const initial = route?.params?.initial || {};

  // Estados iniciales seguros (strings vacíos y booleanos)
  const [news, setNews] = useState({
    title: '',
    summary: '',
    body: '',
    imageUrl: '',
    tagsCSV: '',
    active: true,
    ...initial.news,
  });

  const [user, setUser] = useState({
    email: '',
    firstName: '',
    lastName: '',
    isAdmin: false,
    isOwner: false,
    active: true,
    ...initial.user,
  });

  const [cx, setCx] = useState({
    name: '',
    address: '',
    phone: '',
    photoUrl: '',
    tiposCSV: '',
    canchasJSON: '',
    horariosBaseJSON: '',
    isActive: true,
    ...initial.cx,
  });

  const disabled = useMemo(
    () => !canCreate(col, { news, user, cx }),
    [col, news, user, cx]
  );

  const handleCreate = async () => {
    try {
      let payload = {};
      if (col === 'news') {
        payload = {
          title: t(news.title),
          summary: t(news.summary),
          body: t(news.body),
          imageUrl: t(news.imageUrl),
          tags: parseCSVNumbers(news.tagsCSV).length
            ? parseCSVNumbers(news.tagsCSV)
            : t(news.tagsCSV) // si querés tags string, comentar la línea de numbers y dejar esta
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
          active: !!news.active,
          createdAt: serverTimestamp(),
        };
      } else if (col === 'users') {
        payload = {
          email: t(user.email),
          firstName: t(user.firstName),
          lastName: t(user.lastName),
          isAdmin: !!user.isAdmin,
          isOwner: !!user.isOwner,
          active: !!user.active,
          createdAt: serverTimestamp(),
        };
      } else if (col === 'complejos') {
        payload = {
          name: t(cx.name),
          address: t(cx.address),
          phone: t(cx.phone),
          photoUrl: t(cx.photoUrl),
          tipos: parseCSVNumbers(cx.tiposCSV), // ej: "5,7,11"
          canchas: parseJSONSafe(cx.canchasJSON, {}), // ej: {"5":2,"7":1}
          horariosBase: parseJSONSafe(cx.horariosBaseJSON, {}), // ej: {"5":["20:00","21:00"],"7":["18:00"]}
          isActive: !!cx.isActive,
          createdAt: serverTimestamp(),
        };
      } else {
        Alert.alert('Error', `Colección no soportada: ${String(col)}`);
        return;
      }

      await addDoc(collection(db, col), payload);
      Alert.alert('Listo', `Se creó un documento en "${col}".`);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      keyboardVerticalOffset={Platform.select({ ios: 78, android: 0 })}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Nuevo documento en: {col}</Text>

        {col === 'news' && (
          <View style={styles.card}>
            <Text style={styles.label}>Título *</Text>
            <TextInput
              style={styles.input}
              value={news.title}
              onChangeText={(v) => setNews((s) => ({ ...s, title: v }))}
              placeholder="Ej: Torneo Primavera"
            />

            <Text style={styles.label}>Resumen (summary)</Text>
            <TextInput
              style={styles.input}
              value={news.summary}
              onChangeText={(v) => setNews((s) => ({ ...s, summary: v }))}
              placeholder="Subtítulo de la noticia"
            />

            <Text style={styles.label}>Cuerpo</Text>
            <TextInput
              style={[styles.input, { height: 120 }]}
              value={news.body}
              onChangeText={(v) => setNews((s) => ({ ...s, body: v }))}
              placeholder="Texto principal…"
              multiline
            />

            <Text style={styles.label}>Imagen (URL)</Text>
            <TextInput
              style={styles.input}
              value={news.imageUrl}
              onChangeText={(v) => setNews((s) => ({ ...s, imageUrl: v }))}
              placeholder="https://…"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Tags (separados por coma)</Text>
            <TextInput
              style={styles.input}
              value={news.tagsCSV}
              onChangeText={(v) => setNews((s) => ({ ...s, tagsCSV: v }))}
              placeholder="torneo, junior, femenino"
              autoCapitalize="none"
            />

            <View style={styles.row}>
              <Text style={styles.labelInline}>Visible</Text>
              <Switch
                value={!!news.active}
                onValueChange={(v) => setNews((s) => ({ ...s, active: v }))}
              />
            </View>
          </View>
        )}

        {col === 'users' && (
          <View style={styles.card}>
            <Text style={styles.label}>Email *</Text>
            <TextInput
              style={styles.input}
              value={user.email}
              onChangeText={(v) => setUser((s) => ({ ...s, email: v }))}
              placeholder="mail@dominio.com"
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={user.firstName}
              onChangeText={(v) => setUser((s) => ({ ...s, firstName: v }))}
              placeholder="Nombre"
            />

            <Text style={styles.label}>Apellido</Text>
            <TextInput
              style={styles.input}
              value={user.lastName}
              onChangeText={(v) => setUser((s) => ({ ...s, lastName: v }))}
              placeholder="Apellido"
            />

            <View style={styles.rowBetween}>
              <View style={styles.row}>
                <Text style={styles.labelInline}>isAdmin</Text>
                <Switch
                  value={!!user.isAdmin}
                  onValueChange={(v) => setUser((s) => ({ ...s, isAdmin: v }))}
                />
              </View>
              <View style={styles.row}>
                <Text style={styles.labelInline}>isOwner</Text>
                <Switch
                  value={!!user.isOwner}
                  onValueChange={(v) => setUser((s) => ({ ...s, isOwner: v }))}
                />
              </View>
              <View style={styles.row}>
                <Text style={styles.labelInline}>Activo</Text>
                <Switch
                  value={!!user.active}
                  onValueChange={(v) => setUser((s) => ({ ...s, active: v }))}
                />
              </View>
            </View>
          </View>
        )}

        {col === 'complejos' && (
          <View style={styles.card}>
            <Text style={styles.label}>Nombre *</Text>
            <TextInput
              style={styles.input}
              value={cx.name}
              onChangeText={(v) => setCx((s) => ({ ...s, name: v }))}
              placeholder="Complejo XYZ"
            />

            <Text style={styles.label}>Dirección</Text>
            <TextInput
              style={styles.input}
              value={cx.address}
              onChangeText={(v) => setCx((s) => ({ ...s, address: v }))}
              placeholder="Calle 123, Ciudad"
            />

            <Text style={styles.label}>Teléfono</Text>
            <TextInput
              style={styles.input}
              value={cx.phone}
              onChangeText={(v) => setCx((s) => ({ ...s, phone: v }))}
              placeholder="+54 9 …"
            />

            <Text style={styles.label}>Foto (URL)</Text>
            <TextInput
              style={styles.input}
              value={cx.photoUrl}
              onChangeText={(v) => setCx((s) => ({ ...s, photoUrl: v }))}
              placeholder="https://…"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Tipos (coma sep, ej: 5,7,11)</Text>
            <TextInput
              style={styles.input}
              value={cx.tiposCSV}
              onChangeText={(v) => setCx((s) => ({ ...s, tiposCSV: v }))}
              placeholder="5,7,11"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Canchas (JSON)</Text>
            <TextInput
              style={[styles.input, { height: 90 }]}
              value={cx.canchasJSON}
              onChangeText={(v) => setCx((s) => ({ ...s, canchasJSON: v }))}
              placeholder='{"5":2,"7":1}'
              autoCapitalize="none"
              multiline
            />

            <Text style={styles.label}>Horarios base (JSON)</Text>
            <TextInput
              style={[styles.input, { height: 120 }]}
              value={cx.horariosBaseJSON}
              onChangeText={(v) => setCx((s) => ({ ...s, horariosBaseJSON: v }))}
              placeholder='{"5":["20:00","21:00"],"7":["18:00"]}'
              autoCapitalize="none"
              multiline
            />

            <View style={styles.row}>
              <Text style={styles.labelInline}>Activo</Text>
              <Switch
                value={!!cx.isActive}
                onValueChange={(v) => setCx((s) => ({ ...s, isActive: v }))}
              />
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, disabled && styles.btnDisabled]}
          onPress={handleCreate}
          disabled={disabled}
          activeOpacity={0.9}
        >
          <Text style={styles.btnText}>Crear</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111',
    marginBottom: 6,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    gap: 8,
  },
  label: {
    fontWeight: '800',
    color: '#222',
    marginBottom: 6,
  },
  labelInline: {
    fontWeight: '700',
    color: '#222',
    marginRight: 8,
  },
  input: {
    backgroundColor: '#f7f7f8',
    borderWidth: 1,
    borderColor: '#ececec',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'space-between',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  btn: {
    backgroundColor: '#089e72',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },
});
