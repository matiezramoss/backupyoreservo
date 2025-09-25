// src/isOwner/OwnerPanelScreen.js
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, Platform } from 'react-native';
import { ownerRead, ownerSet, ownerReplace, ownerDelete } from '../services/ownerFirestore';
import Ionicons from '@expo/vector-icons/Ionicons';

function SectionTitle({ children }) {
  return <Text style={{ fontWeight: '900', fontSize: 16, marginBottom: 8 }}>{children}</Text>;
}

function Row({ children }) {
  return <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;
}

function Btn({ label, onPress, type = 'primary' }) {
  const st = [
    styles.btn,
    type === 'danger' && styles.btnDanger,
    type === 'secondary' && styles.btnSecondary,
  ];
  return (
    <TouchableOpacity onPress={onPress} style={st} activeOpacity={0.9}>
      <Text style={styles.btnText}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function OwnerPanelScreen() {
  // ---- Tab simple
  const [tab, setTab] = useState('fs'); // 'fs' | 'complejo' | 'news'

  // ---- Explorer genérico
  const [path, setPath] = useState('complejos'); // ej: complejos / news / complejos/ID/reservas
  const [docId, setDocId] = useState('');        // opcional
  const [json, setJson] = useState('{\n  \n}');   // editor JSON
  const [loading, setLoading] = useState(false);

  // ---- Complejo rápido
  const [cx, setCx] = useState({
    name: '', address: '', phone: '', photoUrl: '',
    lat: '', lng: '',
    tipos: '5,7',          // coma separados -> se parsea a [5,7]
    canchas: '5:1,7:2',    // "tipo:cantidad" coma sep
    horarios: '5:20:00|21:00,7:19:00|20:00', // "tipo:HH:MM|HH:MM"
    isActive: 'true',
  });

  // ---- News rápida
  const [nw, setNw] = useState({
    title: '', body: '', imageUrl: '', tags: 'torneo, sorteo'
  });

  const parseJsonSafe = (txt) => {
    try { return JSON.parse(txt); } catch (e) { throw new Error('JSON inválido'); }
  };

  const parseBool = (s) => String(s).trim().toLowerCase() === 'true';

  const parseTipos = (s) =>
    String(s || '')
      .split(',')
      .map((x) => Number(String(x).trim()))
      .filter((n) => Number.isFinite(n));

  const parseCanchas = (s) => {
    // "5:1,7:2" -> { "5":1, "7":2 }
    const out = {};
    String(s || '').split(',').forEach(pair => {
      const [k, v] = String(pair).split(':').map(p => p.trim());
      if (!k) return;
      const n = Number(v);
      out[k] = Number.isFinite(n) ? n : 1;
    });
    return out;
  };

  const parseHorarios = (s) => {
    // "5:20:00|21:00,7:19:00|20:00" -> { "5":["20:00","21:00"], "7":["19:00","20:00"] }
    const out = {};
    String(s || '').split(',').forEach(seg => {
      const [k, rest] = String(seg).split(':');
      if (!k) return;
      out[String(k).trim()] = (rest || '').split('|').map(x => x.trim()).filter(Boolean);
    });
    return out;
  };

  const handleRead = async () => {
    try {
      setLoading(true);
      const res = await ownerRead(path, docId || undefined);
      setJson(JSON.stringify(res || {}, null, 2));
    } catch (e) {
      Alert.alert('Error al leer', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleSetMerge = async () => {
    try {
      setLoading(true);
      const data = parseJsonSafe(json);
      const id = await ownerSet(path, docId || undefined, data, true);
      if (!docId) setDocId(id);
      Alert.alert('Ok', `Guardado con merge (id: ${id})`);
    } catch (e) {
      Alert.alert('Error al guardar', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleReplace = async () => {
    try {
      setLoading(true);
      const data = parseJsonSafe(json);
      const id = await ownerReplace(path, docId || undefined, data);
      if (!docId) setDocId(id);
      Alert.alert('Ok', `Reemplazado (id: ${id})`);
    } catch (e) {
      Alert.alert('Error al reemplazar', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!docId) return Alert.alert('Falta Document ID');
    try {
      setLoading(true);
      await ownerDelete(path, docId);
      Alert.alert('Ok', `Borrado ${docId}`);
    } catch (e) {
      Alert.alert('Error al borrar', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateComplejo = async () => {
    try {
      setLoading(true);
      const payload = {
        name: cx.name || 'Sin nombre',
        address: cx.address || '',
        phone: cx.phone || '',
        photoUrl: cx.photoUrl || '',
        isActive: parseBool(cx.isActive),
        tipos: parseTipos(cx.tipos),
        canchas: parseCanchas(cx.canchas),
        horariosBase: parseHorarios(cx.horarios),
        direccion: (cx.lat && cx.lng) ? { latitude: Number(cx.lat), longitude: Number(cx.lng) } : undefined,
        createdAt: null, // serverTimestamp en servicio
      };
      const id = await ownerSet('complejos', undefined, payload, true);
      Alert.alert('Ok', `Complejo creado (id: ${id})`);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNews = async () => {
    try {
      setLoading(true);
      const payload = {
        title: nw.title || 'Sin título',
        body: nw.body || '',
        imageUrl: nw.imageUrl || '',
        tags: String(nw.tags || '').split(',').map(t => t.trim()).filter(Boolean),
        createdAt: null, // serverTimestamp en servicio
      };
      const id = await ownerSet('news', undefined, payload, true);
      Alert.alert('Ok', `News creada (id: ${id})`);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      {/* Tabs simples */}
      <View style={styles.tabs}>
        <TouchableOpacity onPress={() => setTab('fs')} style={[styles.tab, tab==='fs' && styles.tabActive]}>
          <Text style={[styles.tabText, tab==='fs' && styles.tabTextActive]}>Firestore</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setTab('complejo')} style={[styles.tab, tab==='complejo' && styles.tabActive]}>
          <Text style={[styles.tabText, tab==='complejo' && styles.tabTextActive]}>Complejo</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setTab('news')} style={[styles.tab, tab==='news' && styles.tabActive]}>
          <Text style={[styles.tabText, tab==='news' && styles.tabTextActive]}>News</Text>
        </TouchableOpacity>
      </View>

      {tab === 'fs' && (
        <View>
          <SectionTitle>Explorador Firestore (owner)</SectionTitle>

          <Text style={styles.label}>Collection path</Text>
          <TextInput value={path} onChangeText={setPath} placeholder="complejos / news / complejos/ABC/reservas" style={styles.input} />

          <Text style={styles.label}>Document ID (opcional)</Text>
          <TextInput value={docId} onChangeText={setDocId} placeholder="(auto-id si vacío)" style={styles.input} />

          <Text style={styles.label}>JSON</Text>
          <TextInput
            value={json}
            onChangeText={setJson}
            multiline
            numberOfLines={12}
            placeholder="{ ... }"
            style={[styles.input, styles.textarea]}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Row>
            <Btn label="Leer" onPress={handleRead} />
            <Btn label="Crear/Actualizar (merge)" onPress={handleSetMerge} />
          </Row>
          <Row>
            <Btn label="Reemplazar (set)" onPress={handleReplace} type="secondary" />
            <Btn label="Borrar" onPress={handleDelete} type="danger" />
          </Row>
        </View>
      )}

      {tab === 'complejo' && (
        <View>
          <SectionTitle>Crear Complejo rápido</SectionTitle>

          <Text style={styles.label}>Nombre</Text>
          <TextInput style={styles.input} value={cx.name} onChangeText={(v)=>setCx(s=>({...s,name:v}))} />

          <Text style={styles.label}>Dirección</Text>
          <TextInput style={styles.input} value={cx.address} onChangeText={(v)=>setCx(s=>({...s,address:v}))} />

          <Text style={styles.label}>Teléfono</Text>
          <TextInput style={styles.input} value={cx.phone} onChangeText={(v)=>setCx(s=>({...s,phone:v}))} />

          <Text style={styles.label}>Foto URL</Text>
          <TextInput style={styles.input} value={cx.photoUrl} onChangeText={(v)=>setCx(s=>({...s,photoUrl:v}))} />

          <Text style={styles.label}>Lat</Text>
          <TextInput style={styles.input} value={cx.lat} onChangeText={(v)=>setCx(s=>({...s,lat:v}))} keyboardType="decimal-pad" />

          <Text style={styles.label}>Lng</Text>
          <TextInput style={styles.input} value={cx.lng} onChangeText={(v)=>setCx(s=>({...s,lng:v}))} keyboardType="decimal-pad" />

          <Text style={styles.label}>Tipos (coma sep, ej: 5,7)</Text>
          <TextInput style={styles.input} value={cx.tipos} onChangeText={(v)=>setCx(s=>({...s,tipos:v}))} />

<Text style={styles.label}>Canchas (mapa &quot;tipo:cantidad&quot;, ej: 5:1,7:2)</Text>
<TextInput style={styles.input} value={cx.canchas} onChangeText={(v)=>setCx(s=>({...s,canchas:v}))} />

<Text style={styles.label}>Horarios (mapa &quot;tipo:HH:MM|HH:MM&quot;, ej: 5:20:00|21:00)</Text>
<TextInput style={styles.input} value={cx.horarios} onChangeText={(v)=>setCx(s=>({...s,horarios:v}))} />


          <Text style={styles.label}>Activo (true/false)</Text>
          <TextInput style={styles.input} value={cx.isActive} onChangeText={(v)=>setCx(s=>({...s,isActive:v}))} />

          <Row>
            <Btn label="Crear Complejo" onPress={handleCreateComplejo} />
          </Row>
        </View>
      )}

      {tab === 'news' && (
        <View>
          <SectionTitle>Publicar News/Torneo</SectionTitle>
          <Text style={styles.label}>Título</Text>
          <TextInput style={styles.input} value={nw.title} onChangeText={(v)=>setNw(s=>({...s,title:v}))} />

          <Text style={styles.label}>Cuerpo</Text>
          <TextInput style={[styles.input, styles.textarea]} value={nw.body} onChangeText={(v)=>setNw(s=>({...s,body:v}))} multiline numberOfLines={6} />

          <Text style={styles.label}>Imagen URL</Text>
          <TextInput style={styles.input} value={nw.imageUrl} onChangeText={(v)=>setNw(s=>({...s,imageUrl:v}))} />

          <Text style={styles.label}>Tags (coma sep)</Text>
          <TextInput style={styles.input} value={nw.tags} onChangeText={(v)=>setNw(s=>({...s,tags:v}))} />

          <Row>
            <Btn label="Publicar" onPress={handleCreateNews} />
          </Row>
        </View>
      )}

      <View style={{ height: 28 }} />
      <Text style={{ color: '#999', fontSize: 12, textAlign: 'center' }}>
        Owner Panel — solo visible si tu user tiene {"{ isOwner: true }"}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#ddd' },
  tabActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  tabText: { fontWeight: '800', color: '#333' },
  tabTextActive: { color: '#fff' },

  label: { fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#e4e4e4', borderRadius: 10, paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    backgroundColor: '#fff',
  },
  textarea: { minHeight: 160, textAlignVertical: 'top' },

  btn: { backgroundColor: '#0a7', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  btnSecondary: { backgroundColor: '#555' },
  btnDanger: { backgroundColor: '#b00020' },
  btnText: { color: '#fff', fontWeight: '800' },
});
