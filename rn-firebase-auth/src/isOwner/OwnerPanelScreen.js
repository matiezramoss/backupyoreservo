// src/isOwner/OwnerPanelScreen.js
// Consola de Owner para manejar BDD (complejos, news y users) con RN puro + Firestore.
// - Sin romper tu UI: sólo fixes necesarios (GeoPoint, undefined y render seguro)
// - isActive toggle
// - direccion (GeoPoint) <-> inputs lat/lng
// - Evita mandar undefined a Firestore (causaba: Unsupported field value: undefined)

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  orderBy,
  query,
  serverTimestamp,
  limit,
  GeoPoint,
} from 'firebase/firestore';
import { db } from '../services/firebase';

// ===== Helpers =====
const toNumber = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const toTrimOrEmpty = (v) => (v == null ? '' : String(v).trim());
const uniq = (arr) => Array.from(new Set(arr));
const isFiniteNum = (v) => Number.isFinite(Number(v));

// elimina claves con valor undefined del objeto
function stripUndefined(obj) {
  const out = {};
  Object.keys(obj || {}).forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
}

// ===== Chip =====
function Chip({ label, active = true, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ===== Fila clave/valor =====
function RowKV({ kValue, vValue, onChangeK, onChangeV, onRemove, kPlaceholder, vPlaceholder }) {
  return (
    <View style={styles.rowKV}>
      <TextInput
        style={[styles.input, styles.kvInput]}
        placeholder={kPlaceholder}
        value={kValue}
        onChangeText={onChangeK}
        autoCapitalize="none"
      />
      <Text style={{ marginHorizontal: 4 }}>→</Text>
      <TextInput
        style={[styles.input, styles.kvInput]}
        placeholder={vPlaceholder}
        value={vValue}
        onChangeText={onChangeV}
        autoCapitalize="none"
      />
      <TouchableOpacity onPress={onRemove} style={[styles.btnSm, styles.btnDanger, { marginLeft: 6 }]}>
        <Text style={styles.btnSmText}>–</Text>
      </TouchableOpacity>
    </View>
  );
}

// ===== Defaults =====
const initialComplejo = {
  name: '',
  phone: '',
  address: '',
  direccion: '',      // texto opcional
  photoUrl: '',
  price: '',
  links: [],
  tipos: [],
  servicios: [],
  canchas: { 5: 0, 6: 0, 7: 0, 10: 0, 11: 0 },
  priceByType: {},
  horariosBase: {},
  lat: '',            // inputs string
  lng: '',
  isActive: true,
};

const initialNews = {
  title: '',
  body: '',
  image: '',
  imageUrl: '',
  tags: [],
  isActive: true,
  active: true,
};

const initialUser = {
  uid: '',
  displayName: '',
  email: '',
  firstName: '',
  lastName: '',
  isActive: true,
  role: 'user',
  isUser: true,
  isAdmin: false,
  isOwner: false,
  adminComplexId: '',
};

export default function OwnerPanelScreen() {
  const [tab, setTab] = useState('complejos'); // 'complejos' | 'news' | 'users'
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [formC, setFormC] = useState(initialComplejo);
  const [formN, setFormN] = useState(initialNews);
  const [formU, setFormU] = useState(initialUser);

  // Inputs auxiliares
  const [tipoInput, setTipoInput] = useState('');
  const [servInput, setServInput] = useState('');
  const [linkDrafts, setLinkDrafts] = useState(['']);
  const [pbtRows, setPbtRows] = useState([{ k: '', v: '' }]);
  const [hbRows, setHbRows] = useState([{ k: '', v: '' }]);

  const collectionPath = useMemo(() => {
    if (tab === 'news') return 'news';
    if (tab === 'users') return 'users';
    return 'complejos';
  }, [tab]);

  // ===== Cargar lista =====
  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      const q = query(collection(db, collectionPath), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      const rows = [];
      snap.forEach((d) => rows.push({ id: d.id, ...d.data() }));
      setItems(rows);
    } catch (e) {
      console.error('cargar', e);
      Alert.alert('Error', e?.message || 'No se pudo cargar');
    } finally {
      setLoading(false);
    }
  }, [collectionPath]);

  useEffect(() => {
    cargar();
    setEditingId(null);
    setFormC(initialComplejo);
    setFormN(initialNews);
    setFormU(initialUser);
    setTipoInput('');
    setServInput('');
    setLinkDrafts(['']);
    setPbtRows([{ k: '', v: '' }]);
    setHbRows([{ k: '', v: '' }]);
  }, [cargar, tab]);

  // ===== Seleccionar =====
  const seleccionar = useCallback(
    async (row) => {
      try {
        setLoading(true);
        const ref = doc(db, collectionPath, row.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) return Alert.alert('Aviso', 'El documento ya no existe');
        const data = snap.data() || {};
        setEditingId(row.id);

        if (tab === 'complejos') {
          const tipos = Array.isArray(data.tipos) ? data.tipos.map((x) => Number(x)) : [];
          const servicios = Array.isArray(data.servicios) ? data.servicios : [];
          const links = Array.isArray(data.links) ? data.links : [];

          const pRows = Object.entries(data.priceByType || {}).map(([k, v]) => ({ k: String(k), v: String(v) }));
          if (pRows.length === 0) pRows.push({ k: '', v: '' });

          const hRows = Object.entries(data.horariosBase || {}).map(([k, arr]) => ({
            k: String(k),
            v: Array.isArray(arr) ? arr.join(',') : '',
          }));
          if (hRows.length === 0) hRows.push({ k: '', v: '' });

          // GeoPoint -> lat/lng (string) en inputs
          const gp = data?.direccion;
          const latFromGp = (gp && (gp.latitude ?? gp._lat)) ?? '';
          const lngFromGp = (gp && (gp.longitude ?? gp._long)) ?? '';

          setFormC({
            ...initialComplejo,
            ...data,
            tipos,
            servicios,
            links,
            lat: data?.lat != null ? String(data.lat) : (latFromGp !== '' ? String(latFromGp) : ''),
            lng: data?.lng != null ? String(data.lng) : (lngFromGp !== '' ? String(lngFromGp) : ''),
            canchas: { ...initialComplejo.canchas, ...(data.canchas || {}) },
            isActive: data?.isActive !== false,
          });
          setPbtRows(pRows);
          setHbRows(hRows);
          setLinkDrafts(links.length ? links : ['']);
        } else if (tab === 'news') {
          setFormN({
            ...initialNews,
            ...data,
            tags: Array.isArray(data.tags) ? data.tags : [],
          });
        } else {
          const hasAdminOf =
            Array.isArray(data.adminOf) && data.adminOf.length > 0 ? String(data.adminOf[0]) : '';
          setFormU({
            ...initialUser,
            ...data,
            adminComplexId: hasAdminOf,
            isUser: data?.isUser !== false,
            isAdmin: !!data?.isAdmin,
            isOwner: !!data?.isOwner,
            isActive: data?.isActive !== false,
          });
        }
      } catch (e) {
        console.error('seleccionar', e);
        Alert.alert('Error', e?.message || 'No se pudo leer');
      } finally {
        setLoading(false);
      }
    },
    [collectionPath, tab]
  );

  const limpiar = useCallback(() => {
    setEditingId(null);
    setFormC(initialComplejo);
    setFormN(initialNews);
    setFormU(initialUser);
    setTipoInput('');
    setServInput('');
    setLinkDrafts(['']);
    setPbtRows([{ k: '', v: '' }]);
    setHbRows([{ k: '', v: '' }]);
  }, []);

  // ===== Guardar =====
  const guardar = useCallback(async () => {
    try {
      setLoading(true);

      if (tab === 'complejos') {
        // priceByType
        const priceByType = {};
        pbtRows.forEach(({ k, v }) => {
          const key = toTrimOrEmpty(k);
          if (key !== '') priceByType[key] = toNumber(v);
        });

        // horariosBase
        const horariosBase = {};
        hbRows.forEach(({ k, v }) => {
          const key = toTrimOrEmpty(k);
          if (key !== '') {
            const arr = String(v)
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean);
            horariosBase[key] = arr;
          }
        });

        // TIPOS
        const tiposClean = uniq((formC.tipos || []).map((x) => Number(x)).filter((x) => Number.isFinite(x)));

        // CANCHAS
        const canchasSanitized = Object.fromEntries(
          Object.entries(formC.canchas || {}).map(([k, val]) => [String(k), toNumber(val)])
        );
        tiposClean.forEach((t) => {
          const key = String(t);
          if (!(key in canchasSanitized)) canchasSanitized[key] = 0;
        });

        // Coordenadas numéricas (si ambas válidas)
        const latNum = isFiniteNum(formC.lat) ? Number(formC.lat) : null;
        const lngNum = isFiniteNum(formC.lng) ? Number(formC.lng) : null;
        const hasBothCoords = latNum !== null && lngNum !== null;

        // Construyo sin undefined
        const basePayload = stripUndefined({
          name: toTrimOrEmpty(formC.name),
          phone: toTrimOrEmpty(formC.phone),
          address: toTrimOrEmpty(formC.address),
          // campo de referencia textual opcional
          direccion: toTrimOrEmpty(formC.direccion),
          photoUrl: toTrimOrEmpty(formC.photoUrl),
          price: toTrimOrEmpty(formC.price),
          links: linkDrafts.map((x) => toTrimOrEmpty(x)).filter(Boolean),
          tipos: tiposClean,
          servicios: uniq((formC.servicios || []).map((x) => toTrimOrEmpty(x)).filter(Boolean)),
          canchas: canchasSanitized,
          priceByType,
          horariosBase,
          isActive: !!formC.isActive,
          updatedAt: serverTimestamp(),
        });

        // Sólo si ambas coords válidas, guardo GeoPoint en *direccion* y también lat/lng numéricos
        if (hasBothCoords) {
          basePayload.direccion = new GeoPoint(latNum, lngNum);
          basePayload.lat = latNum;
          basePayload.lng = lngNum;
        } else {
          // si falta alguna coord, aseguro NO mandar lat/lng (evita undefined en Firestore)
          delete basePayload.lat;
          delete basePayload.lng;
        }

        if (editingId) {
          await updateDoc(doc(db, 'complejos', editingId), basePayload);
          Alert.alert('Actualizado', 'Complejo guardado');
        } else {
          await addDoc(collection(db, 'complejos'), {
            ...basePayload,
            createdAt: serverTimestamp(),
          });
          Alert.alert('Creado', 'Complejo creado');
        }
      } else if (tab === 'news') {
        const payload = stripUndefined({
          ...formN,
          title: toTrimOrEmpty(formN.title),
          body: toTrimOrEmpty(formN.body),
          image: toTrimOrEmpty(formN.image),
          imageUrl: toTrimOrEmpty(formN.imageUrl),
          tags: (formN.tags || []).map((x) => toTrimOrEmpty(x)).filter(Boolean),
          updatedAt: serverTimestamp(),
        });
        if (editingId) {
          await updateDoc(doc(db, 'news', editingId), payload);
          Alert.alert('Actualizado', 'Noticia guardada');
        } else {
          await addDoc(collection(db, 'news'), {
            ...payload,
            createdAt: serverTimestamp(),
          });
          Alert.alert('Creado', 'Noticia creada');
        }
      } else {
        if (formU.isAdmin && !toTrimOrEmpty(formU.adminComplexId)) {
          throw new Error('Si el usuario es Admin, debe tener Complex ID (adminOf)');
        }
        const payload = stripUndefined({
          uid: toTrimOrEmpty(formU.uid) || undefined,
          displayName: toTrimOrEmpty(formU.displayName),
          email: toTrimOrEmpty(formU.email),
          firstName: toTrimOrEmpty(formU.firstName),
          lastName: toTrimOrEmpty(formU.lastName),
          isActive: !!formU.isActive,
          role: toTrimOrEmpty(formU.role) || 'user',
          isUser: !!formU.isUser,
          isAdmin: !!formU.isAdmin,
          isOwner: !!formU.isOwner,
          adminOf:
            formU.isAdmin && toTrimOrEmpty(formU.adminComplexId)
              ? [toTrimOrEmpty(formU.adminComplexId)]
              : [],
          updatedAt: serverTimestamp(),
        });
        if (editingId) {
          await updateDoc(doc(db, 'users', editingId), payload);
          Alert.alert('Actualizado', 'Usuario guardado');
        } else {
          await addDoc(collection(db, 'users'), {
            ...payload,
            createdAt: serverTimestamp(),
          });
          Alert.alert('Creado', 'Usuario creado');
        }
      }

      limpiar();
      cargar();
    } catch (e) {
      console.error('guardar', e);
      Alert.alert('Error', e?.message || 'No se pudo guardar');
    } finally {
      setLoading(false);
    }
  }, [tab, formC, formN, formU, editingId, linkDrafts, pbtRows, hbRows, limpiar, cargar]);

  // ===== Eliminar =====
  const borrar = useCallback(
    (id) => {
      Alert.alert('Eliminar', 'No se puede deshacer. ¿Confirmás?', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteDoc(doc(db, collectionPath, id));
              if (editingId === id) limpiar();
              cargar();
            } catch (e) {
              console.error('borrar', e);
              Alert.alert('Error', e?.message || 'No se pudo eliminar');
            } finally {
              setLoading(false);
            }
          },
        },
      ]);
    },
    [collectionPath, editingId, limpiar, cargar]
  );

  // ===== Aux dinámicos =====
  const addTipo = () => {
    const t = toNumber(tipoInput);
    if (!Number.isFinite(t) || t <= 0) return;
    setFormC((s) => ({ ...s, tipos: uniq([...(s.tipos || []), t]) }));
    setTipoInput('');
  };
  const removeTipo = (t) =>
    setFormC((s) => ({ ...s, tipos: (s.tipos || []).filter((x) => Number(x) !== Number(t)) }));

  const addServicio = () => {
    const s = toTrimOrEmpty(servInput);
    if (!s) return;
    setFormC((prev) => ({ ...prev, servicios: uniq([...(prev.servicios || []), s]) }));
    setServInput('');
  };
  const removeServicio = (s) =>
    setFormC((prev) => ({ ...prev, servicios: (prev.servicios || []).filter((x) => x !== s) }));

  const addLinkRow = () => setLinkDrafts((rows) => [...rows, '']);
  const updateLinkRow = (i, val) =>
    setLinkDrafts((rows) => rows.map((x, idx) => (idx === i ? val : x)));
  const removeLinkRow = (i) =>
    setLinkDrafts((rows) => (rows.length <= 1 ? [''] : rows.filter((_, idx) => idx !== i)));

  const addPbtRow = () => setPbtRows((r) => [...r, { k: '', v: '' }]);
  const updatePbtRow = (i, key, val) =>
    setPbtRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  const removePbtRow = (i) =>
    setPbtRows((r) => (r.length <= 1 ? [{ k: '', v: '' }] : r.filter((_, idx) => idx !== i)));

  const addHbRow = () => setHbRows((r) => [...r, { k: '', v: '' }]);
  const updateHbRow = (i, key, val) =>
    setHbRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: val } : row)));
  const removeHbRow = (i) =>
    setHbRows((r) => (r.length <= 1 ? [{ k: '', v: '' }] : r.filter((_, idx) => idx !== i)));

  // ===== Render lista =====
  const renderItem = ({ item }) => {
    // Dirección segura para <Text> (evita render de objeto GeoPoint)
    const addrStr =
      typeof item.address === 'string' && item.address.trim() !== ''
        ? item.address
        : item?.direccion &&
          ((typeof item.direccion?.latitude === 'number' && typeof item.direccion?.longitude === 'number') ||
            (typeof item.direccion?._lat === 'number' && typeof item.direccion?._long === 'number'))
        ? `${(item.direccion.latitude ?? item.direccion._lat).toFixed(5)}, ${(item.direccion.longitude ?? item.direccion._long).toFixed(5)}`
        : '—';

    const coordsStr =
      typeof item.lat === 'number' && typeof item.lng === 'number'
        ? `${item.lat}, ${item.lng}`
        : (item?.direccion &&
            ((typeof item.direccion?.latitude === 'number' && typeof item.direccion?.longitude === 'number') ||
              (typeof item.direccion?._lat === 'number' && typeof item.direccion?._long === 'number')))
        ? `${(item.direccion.latitude ?? item.direccion._lat).toFixed(5)}, ${(item.direccion.longitude ?? item.direccion._long).toFixed(5)}`
        : '—';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>
            {tab === 'users'
              ? item.displayName || item.email || item.id
              : item.name || item.title || item.id}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => seleccionar(item)} style={styles.btnSm}>
              <Text style={styles.btnSmText}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => borrar(item.id)} style={[styles.btnSm, styles.btnDanger]}>
              <Text style={styles.btnSmText}>Borrar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {tab === 'complejos' && (
          <>
            <Text style={styles.cardMeta}>{addrStr}</Text>
            <Text style={styles.cardMeta}>Tel: {item.phone || '—'}</Text>
            <Text style={styles.cardMeta}>
              Tipos: {Array.isArray(item.tipos) ? item.tipos.join(', ') : '—'}
            </Text>
            <Text style={styles.cardMeta}>Servicios: {(item.servicios || []).join(', ') || '—'}</Text>
            <Text style={styles.cardMeta}>Links: {(item.links || []).length ? item.links.length : 0}</Text>
            <Text style={styles.cardMeta}>Coords: {coordsStr}</Text>
            <Text style={styles.cardMeta}>Activo: {(item.isActive ?? true) ? 'Sí' : 'No'}</Text>
          </>
        )}

        {tab === 'news' && (
          <>
            <Text numberOfLines={2} style={styles.cardMeta}>{item.body || '—'}</Text>
            <Text style={styles.cardMeta}>Tags: {(item.tags || []).join(', ') || '—'}</Text>
            <Text style={styles.cardMeta}>Activo: {(item.isActive ?? item.active) ? 'Sí' : 'No'}</Text>
          </>
        )}

        {tab === 'users' && (
          <>
            <Text style={styles.cardMeta}>{item.email || '—'}</Text>
            <Text style={styles.cardMeta}>
              Flags: {item.isOwner ? 'Owner ' : ''}{item.isAdmin ? 'Admin ' : ''}{item.isUser ?? true ? 'User' : ''}
            </Text>
            <Text style={styles.cardMeta}>
              adminOf: {Array.isArray(item.adminOf) && item.adminOf.length ? item.adminOf.join(', ') : '—'}
            </Text>
          </>
        )}
      </View>
    );
  };

  const keyExtractor = (row) => row.id;

  // ===== UI =====
  return (
    <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>Owner Panel</Text>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity onPress={() => setTab('complejos')} style={[styles.tab, tab === 'complejos' && styles.tabActive]}>
            <Text style={[styles.tabText, tab === 'complejos' && styles.tabTextActive]}>Complejos</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('news')} style={[styles.tab, tab === 'news' && styles.tabActive]}>
            <Text style={[styles.tabText, tab === 'news' && styles.tabTextActive]}>News</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('users')} style={[styles.tab, tab === 'users' && styles.tabActive]}>
            <Text style={[styles.tabText, tab === 'users' && styles.tabTextActive]}>Users</Text>
          </TouchableOpacity>
        </View>

        {/* ===== COMPLEJOS ===== */}
        {tab === 'complejos' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{editingId ? 'Editar complejo' : 'Nuevo complejo'}</Text>
              <TouchableOpacity onPress={limpiar}><Text style={styles.link}>Limpiar</Text></TouchableOpacity>
            </View>

            {/* Activo */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Chip
                label={`Activo: ${formC.isActive ? 'Sí' : 'No'}`}
                active={!!formC.isActive}
                onPress={() => setFormC((s) => ({ ...s, isActive: !s.isActive }))}
              />
            </View>

            {/* básicos */}
            <TextInput style={styles.input} placeholder="Nombre" value={formC.name} onChangeText={(t) => setFormC((s) => ({ ...s, name: t }))} />
            <TextInput style={styles.input} placeholder="Tel\u00E9fono" value={formC.phone} onChangeText={(t) => setFormC((s) => ({ ...s, phone: t }))} keyboardType="phone-pad" />
            <TextInput style={styles.input} placeholder="Direcci\u00F3n (texto visible)" value={formC.address} onChangeText={(t) => setFormC((s) => ({ ...s, address: t }))} />
            <TextInput style={styles.input} placeholder="Referencia/Direcci\u00F3n (texto)" value={formC.direccion} onChangeText={(t) => setFormC((s) => ({ ...s, direccion: t }))} />
            <TextInput style={styles.input} placeholder="Foto URL" value={formC.photoUrl} onChangeText={(t) => setFormC((s) => ({ ...s, photoUrl: t }))} autoCapitalize="none" />
            <TextInput style={styles.input} placeholder={'Precio visible (string, ej ' + String.fromCharCode(34) + '$45.000' + String.fromCharCode(34) + ')'} value={formC.price} onChangeText={(t) => setFormC((s) => ({ ...s, price: t }))} />

            {/* TIPOS */}
            <Text style={styles.label}>Tipos de cancha</Text>
            <View style={styles.rowAdd}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Ej: 5 (agreg\u00E1 de a uno)"
                value={tipoInput}
                onChangeText={setTipoInput}
                keyboardType="number-pad"
              />
              <TouchableOpacity onPress={addTipo} style={[styles.btnSm, { marginLeft: 8 }]}>
                <Text style={styles.btnSmText}>+</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.wrap}>
              {(formC.tipos || []).map((t) => (
                <Chip key={`t-${t}`} label={`${t}`} onPress={() => removeTipo(t)} />
              ))}
            </View>

            {/* SERVICIOS */}
            <Text style={styles.label}>Servicios</Text>
            <View style={styles.rowAdd}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Escrib\u00ED un servicio y presion\u00E1 + (ej: buffet, estacionamiento)"
                value={servInput}
                onChangeText={setServInput}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={addServicio} style={[styles.btnSm, { marginLeft: 8 }]}>
                <Text style={styles.btnSmText}>+</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.wrap}>
              {(formC.servicios || []).map((s) => (
                <Chip key={`s-${s}`} label={s} onPress={() => removeServicio(s)} />
              ))}
            </View>

            {/* LINKS */}
            <Text style={styles.label}>Sitios y redes (links)</Text>
            {linkDrafts.map((val, i) => (
              <View key={`link-${i}`} style={styles.rowAdd}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="https://..., @instagram, facebook.com/..."
                  value={val}
                  onChangeText={(t) => updateLinkRow(i, t)}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => removeLinkRow(i)} style={[styles.btnSm, styles.btnDanger, { marginLeft: 8 }]}>
                  <Text style={styles.btnSmText}>–</Text>
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity onPress={addLinkRow} style={[styles.btnSm, { alignSelf: 'flex-start' }]}>
              <Text style={styles.btnSmText}>+ Agregar link</Text>
            </TouchableOpacity>

            {/* COORDS */}
            <Text style={styles.label}>Coordenadas</Text>
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Latitud" value={String(formC.lat)} onChangeText={(t) => setFormC((s) => ({ ...s, lat: t }))} keyboardType="decimal-pad" />
              <TextInput style={styles.input} placeholder="Longitud" value={String(formC.lng)} onChangeText={(t) => setFormC((s) => ({ ...s, lng: t }))} keyboardType="decimal-pad" />
            </View>

            {/* priceByType */}
            <Text style={styles.label}>priceByType (tipo \u2192 precio)</Text>
            {pbtRows.map((row, i) => (
              <RowKV
                key={`pbt-${i}`}
                kValue={row.k}
                vValue={row.v}
                kPlaceholder="Tipo (ej: 5)"
                vPlaceholder="Precio (n\u00FAmero)"
                onChangeK={(t) => updatePbtRow(i, 'k', t)}
                onChangeV={(t) => updatePbtRow(i, 'v', t)}
                onRemove={() => removePbtRow(i)}
              />
            ))}
            <TouchableOpacity onPress={addPbtRow} style={[styles.btnSm, { alignSelf: 'flex-start' }]}>
              <Text style={styles.btnSmText}>+ Agregar par</Text>
            </TouchableOpacity>

            {/* horariosBase */}
            <Text style={styles.label}>
              {'horariosBase (tipo \u2192 ' + String.fromCharCode(34) + '08:00,09:00' + String.fromCharCode(34) + ')'}
            </Text>
            {hbRows.map((row, i) => (
              <RowKV
                key={`hb-${i}`}
                kValue={row.k}
                vValue={row.v}
                kPlaceholder="Tipo (ej: 5)"
                vPlaceholder={'Horarios ' + String.fromCharCode(34) + '08:00,09:00' + String.fromCharCode(34)}
                onChangeK={(t) => updateHbRow(i, 'k', t)}
                onChangeV={(t) => updateHbRow(i, 'v', t)}
                onRemove={() => removeHbRow(i)}
              />
            ))}
            <TouchableOpacity onPress={addHbRow} style={[styles.btnSm, { alignSelf: 'flex-start' }]}>
              <Text style={styles.btnSmText}>+ Agregar par</Text>
            </TouchableOpacity>

            {/* CANCHAS */}
            <Text style={styles.label}>canchas (cantidades por tipo)</Text>
            <View style={styles.grid4}>
              {uniq([...Object.keys(formC.canchas || {}), ...(formC.tipos || []).map(String)]).map((k) => (
                <View style={styles.gridCell} key={`can-${k}`}>
                  <Text style={styles.badge}>{k}</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={String(formC.canchas?.[k] ?? 0)}
                    onChangeText={(t) =>
                      setFormC((s) => ({ ...s, canchas: { ...(s.canchas || {}), [k]: toNumber(t) } }))
                    }
                  />
                </View>
              ))}
            </View>

            <TouchableOpacity disabled={loading} onPress={guardar} style={[styles.btnPrimary, loading && { opacity: 0.6 }]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>{editingId ? 'Guardar cambios' : 'Crear complejo'}</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ===== NEWS ===== */}
        {tab === 'news' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{editingId ? 'Editar noticia' : 'Nueva noticia'}</Text>
              <TouchableOpacity onPress={limpiar}><Text style={styles.link}>Limpiar</Text></TouchableOpacity>
            </View>

            <TextInput style={styles.input} placeholder="T\u00EDtulo" value={formN.title} onChangeText={(t) => setFormN((s) => ({ ...s, title: t }))} />
            <TextInput style={[styles.input, { minHeight: 100 }]} placeholder="Cuerpo" value={formN.body} onChangeText={(t) => setFormN((s) => ({ ...s, body: t }))} multiline />
            <TextInput style={styles.input} placeholder="Imagen (image)" value={formN.image} onChangeText={(t) => setFormN((s) => ({ ...s, image: t }))} autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Imagen URL (imageUrl)" value={formN.imageUrl} onChangeText={(t) => setFormN((s) => ({ ...s, imageUrl: t }))} autoCapitalize="none" />
            <TextInput
              style={styles.input}
              placeholder="Tags (coma): Sorteo, Torneo"
              value={(formN.tags || []).join(', ')}
              onChangeText={(t) => setFormN((s) => ({ ...s, tags: t.split(',').map((x) => x.trim()).filter(Boolean) }))}
            />

            <TouchableOpacity disabled={loading} onPress={guardar} style={[styles.btnPrimary, loading && { opacity: 0.6 }]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>{editingId ? 'Guardar cambios' : 'Crear noticia'}</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ===== USERS ===== */}
        {tab === 'users' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{editingId ? 'Editar usuario' : 'Nuevo usuario'}</Text>
              <TouchableOpacity onPress={limpiar}><Text style={styles.link}>Limpiar</Text></TouchableOpacity>
            </View>

            <TextInput style={styles.input} placeholder="UID (opcional si ya existe)" value={formU.uid} onChangeText={(t) => setFormU((s) => ({ ...s, uid: t }))} autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Display Name" value={formU.displayName} onChangeText={(t) => setFormU((s) => ({ ...s, displayName: t }))} />
            <TextInput style={styles.input} placeholder="Email" value={formU.email} onChangeText={(t) => setFormU((s) => ({ ...s, email: t }))} autoCapitalize="none" keyboardType="email-address" />
            <View style={styles.grid2}>
              <TextInput style={styles.input} placeholder="Nombre" value={formU.firstName} onChangeText={(t) => setFormU((s) => ({ ...s, firstName: t }))} />
              <TextInput style={styles.input} placeholder="Apellido" value={formU.lastName} onChangeText={(t) => setFormU((s) => ({ ...s, lastName: t }))} />
            </View>

            <View style={styles.rowChips}>
              <Chip label={`isUser: ${formU.isUser ? 'S\u00ED' : 'No'}`} active={!!formU.isUser} onPress={() => setFormU((s) => ({ ...s, isUser: !s.isUser }))} />
              <Chip label={`isAdmin: ${formU.isAdmin ? 'S\u00ED' : 'No'}`} active={!!formU.isAdmin} onPress={() => setFormU((s) => ({ ...s, isAdmin: !s.isAdmin }))} />
              <Chip label={`isOwner: ${formU.isOwner ? 'S\u00ED' : 'No'}`} active={!!formU.isOwner} onPress={() => setFormU((s) => ({ ...s, isOwner: !s.isOwner }))} />
            </View>

            <TextInput style={styles.input} placeholder="Role (user/admin/owner)" value={formU.role} onChangeText={(t) => setFormU((s) => ({ ...s, role: t }))} />

            <Text style={styles.label}>Admin Of (Complex ID)</Text>
            <TextInput
              style={[styles.input, formU.isAdmin && !formU.adminComplexId ? styles.inputWarn : null]}
              placeholder="complejos/{ID} (requerido si isAdmin)"
              value={formU.adminComplexId}
              onChangeText={(t) => setFormU((s) => ({ ...s, adminComplexId: t }))}
              autoCapitalize="none"
            />

            <TouchableOpacity disabled={loading} onPress={guardar} style={[styles.btnPrimary, loading && { opacity: 0.6 }]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>{editingId ? 'Guardar cambios' : 'Crear usuario'}</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* ===== Lista ===== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Listado ({items.length})</Text>
            <TouchableOpacity onPress={cargar}><Text style={styles.link}>Recargar</Text></TouchableOpacity>
          </View>

          {loading && items.length === 0 ? (
            <ActivityIndicator />
          ) : items.length === 0 ? (
            <Text style={{ color: '#777' }}>No hay documentos.</Text>
          ) : (
            <FlatList data={items} renderItem={renderItem} keyExtractor={keyExtractor} scrollEnabled={false} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ===== Styles =====
const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  h1: { fontSize: 24, fontWeight: '800' },

  tabs: { flexDirection: 'row', backgroundColor: '#eef1f5', borderRadius: 12, padding: 4, marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontWeight: '700', color: '#556' },
  tabTextActive: { color: '#0a7f3f' },

  section: { backgroundColor: '#fff', borderRadius: 16, padding: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },

  input: { backgroundColor: '#f6f7f9', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginVertical: 6, borderWidth: 1, borderColor: '#e3e6ea' },
  inputWarn: { borderColor: '#d88' },
  label: { fontWeight: '700', marginTop: 6 },

  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#cfd6dd', margin: 4, backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#e9fbf1', borderColor: '#a5e5bf' },
  chipText: { fontWeight: '600', color: '#333' },
  chipTextActive: { color: '#0a7f3f' },

  grid2: { flexDirection: 'row', gap: 8 },
  grid4: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  gridCell: { flex: 1, minWidth: 100 },

  rowAdd: { flexDirection: 'row', alignItems: 'center' },
  rowKV: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  kvInput: { flex: 1 },

  btnPrimary: { backgroundColor: '#0a7f3f', paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },

  card: { backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#edf0f4', marginVertical: 6 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardMeta: { color: '#555', marginTop: 4 },

  btnSm: { backgroundColor: '#0a7f3f', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  btnDanger: { backgroundColor: '#b00020' },
  btnSmText: { color: '#fff', fontWeight: '700' },

  link: { color: '#0a7f3f', fontWeight: '700' },

  rowChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  badge: { backgroundColor: '#eef1f5', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', fontWeight: '700' },
});
