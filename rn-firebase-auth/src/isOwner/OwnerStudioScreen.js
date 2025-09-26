// src/isOwner/OwnerStudioScreen.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
  Platform,
  FlatList,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Timestamp } from 'firebase/firestore';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthProvider';
import {
  ownerListDocs,
  ownerGetDoc,
  ownerCreate,
  ownerUpdateFields,
  ownerReplace,
  ownerDelete,
} from '../services/ownerFirestore';

/* ───────────────── helpers ───────────────── */
const DEFAULT_COLLECTIONS = ['complejos', 'news', 'users'];

const readActive = (o = {}) => {
  if (typeof o.isActive === 'boolean') return o.isActive;
  if (typeof o.active === 'boolean') return o.active;
  if (typeof o.visible === 'boolean') return o.visible;
  if (typeof o.status === 'string') return o.status !== 'disabled';
  return false;
};
const buildActivePatch = (value, current = {}) => {
  const patch = { isActive: value, active: value };
  if ('visible' in current && typeof current.visible === 'boolean') patch.visible = value;
  if ('status' in current && typeof current.status === 'string') patch.status = value ? 'enabled' : 'disabled';
  return patch;
};
const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const stringifyVal = (v) => {
  if (v instanceof Timestamp) return v.toDate().toISOString();
  if (isPlainObject(v) || Array.isArray(v)) {
    try { return JSON.stringify(v); } catch { return String(v); }
  }
  return String(v ?? '');
};
const tryParseNumber = (s) => {
  if (s === '' || s === null || s === undefined) return null;
  const n = Number(String(s).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/* ───────────────── screen ───────────────── */
export default function OwnerStudioScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { profile } = useAuth?.() || {};
  const isOwner = profile?.isOwner === true;

  const [collectionPath, setCollectionPath] = useState(DEFAULT_COLLECTIONS[0]);
  const [customCollection, setCustomCollection] = useState('');
  const [loading, setLoading] = useState(false);
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState('');

  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [busyDoc, setBusyDoc] = useState(false);

  const effectiveCollection = useMemo(
    () => (customCollection.trim() ? customCollection.trim() : collectionPath),
    [collectionPath, customCollection]
  );

  // Si volvemos desde la pantalla de alta con openId => abrirlo
  useFocusEffect(
    React.useCallback(() => {
      const openId = route?.params?.openId;
      const col = route?.params?.collection;
      if (openId && col) {
        setCustomCollection('');
        setCollectionPath(col);
        setTimeout(async () => {
          await loadDocs();
          await openDoc(openId);
          navigation.setParams({ openId: undefined, collection: undefined });
        }, 50);
      }
    }, [route?.params])
  );

  useEffect(() => {
    if (!isOwner) return;
    loadDocs(true);
  }, [isOwner, effectiveCollection]);

  async function loadDocs(clearSel = false) {
    try {
      setLoading(true);
      if (clearSel) {
        setSelectedId(null);
        setSelected(null);
        setEditDraft({});
      }
      const rows = await ownerListDocs(effectiveCollection);
      setDocs(rows);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  async function openDoc(id) {
    try {
      setBusyDoc(true);
      setSelectedId(id);
      const data = await ownerGetDoc(effectiveCollection, id);
      setSelected(data || {});
      setEditDraft(sanitizeDraft(data || {}));
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  function sanitizeDraft(obj) {
    const out = { ...(obj || {}) };
    for (const k of Object.keys(out)) {
      const v = out[k];
      if (Array.isArray(v) && v.every((x) => typeof x === 'string')) {
        out[k] = v.join(', ');
      } else if (v instanceof Timestamp) {
        out[k] = v.toDate().toISOString();
      }
    }
    return out;
  }

  function coerceDraftForSave(draft) {
    const out = {};
    for (const [k, v] of Object.entries(draft || {})) {
      if (typeof v === 'boolean' || typeof v === 'number') { out[k] = v; continue; }
      if (typeof v === 'string' && v.trim() !== '') {
        const maybeNum = tryParseNumber(v.trim());
        if (maybeNum !== null && String(maybeNum) === v.trim()) { out[k] = maybeNum; continue; }
      }
      if (typeof v === 'string' && v.includes(',') && (k === 'tags' || k === 'servicios')) {
        out[k] = v.split(',').map((s) => s.trim()).filter(Boolean); continue;
      }
      if (typeof v === 'string' && (v.trim().startsWith('{') || v.trim().startsWith('['))) {
        try { out[k] = JSON.parse(v); continue; } catch {}
      }
      out[k] = v;
    }
    return out;
  }

  async function onMergeUpdate() {
    if (!selectedId) return;
    try {
      setBusyDoc(true);
      const data = coerceDraftForSave(editDraft);
      await ownerUpdateFields(effectiveCollection, selectedId, data);
      await openDoc(selectedId);
      await loadDocs();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  async function onReplaceSet() {
    if (!selectedId) return;
    try {
      setBusyDoc(true);
      const data = coerceDraftForSave(editDraft);
      await ownerReplace(effectiveCollection, selectedId, data);
      await openDoc(selectedId);
      await loadDocs();
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setBusyDoc(false);
    }
  }

  async function onDelete() {
    if (!selectedId) return;
    Alert.alert(
      'Borrar documento',
      `¿Seguro que querés borrar "${selectedId}" de ${effectiveCollection}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusyDoc(true);
              await ownerDelete(effectiveCollection, selectedId);
              setSelectedId(null);
              setSelected(null);
              setEditDraft({});
              await loadDocs();
            } catch (e) {
              Alert.alert('Error', String(e?.message || e));
            } finally {
              setBusyDoc(false);
            }
          },
        },
      ]
    );
  }

  async function toggleActiveRow(item, val) {
    try {
      const patch = buildActivePatch(val, item);
      await ownerUpdateFields(effectiveCollection, item.id, patch);
      setDocs((arr) => arr.map((r) => (r.id === item.id ? { ...r, ...patch } : r)));
      if (selectedId === item.id) {
        setSelected((s) => ({ ...(s || {}), ...patch }));
        setEditDraft((s) => ({ ...(s || {}), ...patch }));
      }
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  }

  const filteredDocs = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((d) => d.id.toLowerCase().includes(q));
  }, [docs, filter]);

  if (!isOwner) {
    return (
      <View style={styles.centerScreen}>
        <Ionicons name="lock-closed-outline" size={30} color="#999" />
        <Text style={{ marginTop: 8, color: '#777' }}>No autorizado (isOwner: false)</Text>
      </View>
    );
  }

  /* ─────────── render principal con FlatList raíz ─────────── */
  const Header = (
    <>
      {/* Top bar */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Owner Studio</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => loadDocs(true)}>
            <Ionicons name="refresh" size={16} color="#111" />
            <Text style={styles.actionText}>Recargar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionPrimary]}
            onPress={() =>
              navigation.navigate('OwnerCreateDoc', { collection: effectiveCollection })
            }
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={[styles.actionText, { color: '#fff' }]}>Nuevo doc</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Selector de colecciones */}
      <View style={styles.section}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {DEFAULT_COLLECTIONS.map((c) => {
            const activeChip = !customCollection && collectionPath === c;
            return (
              <TouchableOpacity
                key={c}
                onPress={() => {
                  setCustomCollection('');
                  setCollectionPath(c);
                }}
                style={[styles.chip, activeChip && styles.chipActive]}
              >
                <Text style={[styles.chipText, activeChip && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Collection path (libre) — ej: complejos / news"
            value={customCollection}
            onChangeText={setCustomCollection}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { width: 160 }]}
            placeholder="Filtrar por ID…"
            value={filter}
            onChangeText={setFilter}
            autoCapitalize="none"
          />
        </View>
      </View>

      {/* Encabezado de lista */}
      <View style={styles.section}>
        <View style={[styles.card, { marginBottom: 0, paddingVertical: 10 }]}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>
              {effectiveCollection} <Text style={styles.countText}>({filteredDocs.length})</Text>
            </Text>
            {loading && <ActivityIndicator />}
          </View>
        </View>
      </View>
    </>
  );

  const Footer = (
    <View style={[styles.section, { paddingBottom: 28 }]}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Detalle {selectedId ? `— ${selectedId}` : ''}</Text>
          {busyDoc && <ActivityIndicator />}
        </View>

        {!selectedId ? (
          <Text style={styles.muted}>Seleccioná un documento para ver/editar.</Text>
        ) : (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={styles.label}>Activo</Text>
              <Switch
                value={readActive(editDraft)}
                onValueChange={(v) => setEditDraft((s) => ({ ...s, ...buildActivePatch(v, s) }))}
              />
            </View>

            {['title', 'summary', 'body', 'image', 'photoUrl', 'name', 'address', 'phone'].map((k) =>
              k in (selected || {}) || k in editDraft ? (
                <View key={k}>
                  <Text style={styles.label}>{k}</Text>
                  <TextInput
                    style={[styles.input, { minHeight: k === 'body' ? 100 : 44 }]}
                    multiline={k === 'body'}
                    value={String(editDraft[k] ?? '')}
                    onChangeText={(v) => setEditDraft((s) => ({ ...s, [k]: v }))}
                    autoCapitalize="none"
                  />
                </View>
              ) : null
            )}

            {Object.keys(selected || {})
              .filter((k) => !['isActive', 'active', 'visible', 'status', 'createdAt'].includes(k))
              .map((k) => (
                <FieldEditor
                  key={k}
                  k={k}
                  val={selected[k]}
                  draftVal={editDraft[k]}
                  onChange={(v) => setEditDraft((s) => ({ ...s, [k]: v }))}
                />
              ))}

            <View style={{ height: 6 }} />

            {/* Botonera (renombrada para evitar conflicto de estilos) */}
            <View style={styles.docActionsRow}>
              <TouchableOpacity onPress={onMergeUpdate} activeOpacity={0.92} style={[styles.docActionBtn, styles.docActionBtnGreen]}>
                <Ionicons name="save-outline" size={18} color="#fff" />
                <Text style={styles.docActionText}>Actualizar (merge)</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={onReplaceSet} activeOpacity={0.92} style={[styles.docActionBtn, styles.docActionBtnGray]}>
                <Ionicons name="swap-vertical-outline" size={18} color="#fff" />
                <Text style={styles.docActionText}>Reemplazar (set)</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={onDelete} activeOpacity={0.92} style={[styles.docActionBtn, styles.docActionBtnRed]}>
                <Ionicons name="trash-outline" size={18} color="#fff" />
                <Text style={styles.docActionText}>Borrar</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: Platform.select({ ios: 18, android: 24 }) }} />
          </View>
        )}
      </View>
    </View>
  );

  return (
    <FlatList
      data={filteredDocs}
      keyExtractor={(it) => it.id}
      ListHeaderComponent={Header}
      ListFooterComponent={Footer}
      contentContainerStyle={{ paddingBottom: 12, backgroundColor: '#f6f7f9' }}
      renderItem={({ item }) => {
        const act = readActive(item);
        const activeRow = selectedId === item.id;
        return (
          <View style={styles.section}>
            <TouchableOpacity onPress={() => openDoc(item.id)} style={[styles.row, activeRow && styles.rowActive]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{item.id}</Text>
                {!!item.createdAt && (
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'center' }}>
                <Text style={[styles.kbd, { marginBottom: 4 }]}>activo</Text>
                <Switch value={act} onValueChange={(v) => toggleActiveRow(item, v)} />
              </View>
            </TouchableOpacity>
          </View>
        );
      }}
      ItemSeparatorComponent={() => <View style={{ height: 0 }} />}
    />
  );
}

/* ─────────── FieldEditor ─────────── */
function FieldEditor({ k, val, draftVal, onChange }) {
  const base =
    typeof val === 'boolean' ? 'boolean' :
    typeof val === 'number' ? 'number' :
    Array.isArray(val) && val.every((x) => typeof x === 'string') ? 'string[]' :
    (val && typeof val === 'object' && !Array.isArray(val)) ? 'object' : 'string';

  if (['title','summary','body','image','photoUrl','name','address','phone'].includes(k)) return null;

  if (base === 'boolean') {
    return (
      <View style={styles.kvRow}>
        <Text style={[styles.label, { minWidth: 96 }]}>{k}</Text>
        <Switch value={!!draftVal} onValueChange={(v) => onChange(v)} />
      </View>
    );
  }
  if (base === 'number') {
    return (
      <View>
        <Text style={styles.label}>{k}</Text>
        <TextInput
          style={styles.input}
          value={String(draftVal ?? '')}
          onChangeText={(v) => {
            const n = tryParseNumber(v);
            onChange(n ?? v);
          }}
          keyboardType="decimal-pad"
        />
      </View>
    );
  }
  if (base === 'string[]') {
    const list = Array.isArray(draftVal)
      ? draftVal
      : String(draftVal ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    return (
      <View>
        <Text style={styles.label}>{k} (coma sep.)</Text>
        <TextInput
          style={styles.input}
          value={Array.isArray(draftVal) ? draftVal.join(', ') : String(draftVal ?? '')}
          onChangeText={onChange}
          autoCapitalize="none"
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {list.map((tag, i) => (
            <View key={`${k}-${tag}-${i}`} style={chipStyles.badge}>
              <Text style={chipStyles.badgeText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }
  if (base === 'object') {
    return (
      <View>
        <Text style={styles.label}>{k} (JSON)</Text>
        <TextInput
          style={[styles.inputMono, { minHeight: 120 }]}
          multiline
          value={typeof draftVal === 'string' ? draftVal : stringifyVal(draftVal)}
          onChangeText={onChange}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
    );
  }
  return (
    <View>
      <Text style={styles.label}>{k}</Text>
      <TextInput
        style={styles.input}
        value={String(draftVal ?? '')}
        onChangeText={onChange}
        autoCapitalize="none"
      />
    </View>
  );
}

/* ─────────── styles ─────────── */
const styles = StyleSheet.create({
  centerScreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#111', flex: 1 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10, backgroundColor: '#f1f5f9',
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  actionPrimary: { backgroundColor: '#0a7', borderColor: '#0a7' },
  actionText: { fontWeight: '800', color: '#111' },
  section: { paddingHorizontal: 14, paddingTop: 12, gap: 10 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipText: { fontWeight: '900', color: '#111' },
  chipTextActive: { color: '#fff' },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, paddingHorizontal: 12,
    paddingVertical: Platform.select({ ios: 10, android: 8 }),
  },
  inputMono: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, padding: 10,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }), fontSize: 13,
  },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#eee' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontWeight: '900', fontSize: 16, color: '#111', flex: 1 },
  countText: { color: '#6b7280', fontWeight: '700' },
  muted: { color: '#6b7280' },
  row: {
    padding: 10, borderWidth: 1, borderColor: '#eee', backgroundColor: '#fff',
    borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  rowActive: { borderColor: '#0a7' },
  rowTitle: { fontWeight: '800', color: '#111', maxWidth: '90%' },
  rowSub: { color: '#6b7280', fontSize: 12 },
  kbd: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f7f7f7',
    fontWeight: '800',
  },
  label: { fontWeight: '800', marginTop: 8, marginBottom: 6, color: '#111' },
  kvRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  // ⬇️ estilos de botonera de DETALLE (renombrados)
  docActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  docActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  docActionBtnGreen: { backgroundColor: '#0a7' },
  docActionBtnGray:  { backgroundColor: '#6b7280' },
  docActionBtnRed:   { backgroundColor: '#b91c1c' },
  docActionText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  // ⬆️ fin
});

const chipStyles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
    backgroundColor: '#eef9f4', borderWidth: 1, borderColor: '#d7efe6',
  },
  badgeText: { color: '#0a7', fontWeight: '800' },
});
