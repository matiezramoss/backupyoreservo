// src/isOwner/OwnerCreateDoc.js
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, Alert, Platform } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useRoute, useNavigation } from '@react-navigation/native';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

const TYPES = [5, 6, 7, 11];
const HOURS = Array.from({ length: 16 }, (_, i) => `${String(8 + i).padStart(2,'0')}:00`);

export default function OwnerCreateDoc() {
  const route = useRoute();
  const navigation = useNavigation();
  const collectionPath = route?.params?.collection || 'complejos';

  // básicos
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [website, setWebsite] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [reglamentos, setReglamentos] = useState('');
  const [servicioInput, setServicioInput] = useState('');
  const [servicios, setServicios] = useState([]);
  const [redes, setRedes] = useState({ instagram: '', facebook: '', tiktok: '' });

  // coords
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  // canchas y horarios base
  const [canchas, setCanchas] = useState({});              // { "5": n, ... }
  const [horariosBase, setHorariosBase] = useState({});    // { "5": ["08:00",...], ... }
  const [tipos, setTipos] = useState([]);                  // [5,6...]

  // precio por tipo
  const [priceByTipo, setPriceByTipo] = useState({});      // { "5": 35000, ... }

  const toggleTipo = (t) => {
    setTipos((arr) => arr.includes(t) ? arr.filter(x => x!==t) : [...arr, t]);
  };

  const stepCancha = (t, delta) => {
    setCanchas((obj) => {
      const cur = Number(obj?.[t] || 0);
      const next = Math.max(0, cur + delta);
      return { ...obj, [t]: next };
    });
  };

  const toggleHoraTipo = (t, hora) => {
    setHorariosBase((obj) => {
      const key = String(t);
      const list = Array.isArray(obj[key]) ? obj[key] : [];
      const has = list.includes(hora);
      const next = has ? list.filter(h => h !== hora) : [...list, hora];
      return { ...obj, [key]: next.sort() };
    });
  };

  const setPrecio = (t, val) => {
    const n = Number(String(val).replace(/[^\d.]/g, ''));
    setPriceByTipo((obj) => ({ ...obj, [t]: Number.isFinite(n) ? n : '' }));
  };

  const addServicio = () => {
    const v = servicioInput.trim();
    if (!v) return;
    setServicios((arr) => arr.includes(v) ? arr : [...arr, v]);
    setServicioInput('');
  };
  const removeServicio = (v) => setServicios(arr => arr.filter(x => x!==v));

  const usarMiUbicacion = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLat(String(loc.coords.latitude));
      setLng(String(loc.coords.longitude));
    } catch {}
  };

  const canCreate = useMemo(() => name.trim().length > 0, [name]);

  const onCreate = async () => {
    try {
      if (!canCreate) {
        Alert.alert('Faltan datos', 'Completá al menos el nombre.');
        return;
      }
      const payload = {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        photoUrl: photoUrl.trim(),
        website: website.trim(),
        descripcion: descripcion.trim(),
        reglamentos: reglamentos.trim(),
        servicios: servicios,
        redes,
        tipos,                // array de números
        canchas,              // mapa tipo -> count
        horariosBase,         // mapa tipo -> [horas]
        priceByTipo,          // mapa tipo -> precio
        isActive: true,
        createdAt: serverTimestamp(),
        adminUids: [],        // opcional, luego podés editarlo en Studio
      };

      // coords: guardo address plano y coords en 'direccion' y 'direccionGeo' compatibles con lo que ya usás
      const numLat = Number(lat), numLng = Number(lng);
      if (Number.isFinite(numLat) && Number.isFinite(numLng)) {
        payload.direccion = { latitude: numLat, longitude: numLng };
        // para GeoPoint real, lo normalizamos del lado que lee (ya tenés getLatLng robusto)
        payload.direccionGeo = { _lat: numLat, _long: numLng };
      }

      const col = collection(db, collectionPath);
      const ref = await addDoc(col, payload);

      Alert.alert('OK', `Creado: ${ref.id}`);
      navigation.navigate('OwnerPanel', { openId: ref.id, collection: collectionPath });
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 24 }}>
      <Text style={s.h1}>Nuevo {collectionPath.slice(0,1).toUpperCase() + collectionPath.slice(1)}</Text>

      <Text style={s.label}>Nombre</Text>
      <TextInput style={s.input} value={name} onChangeText={setName} />

      <Text style={s.label}>Dirección</Text>
      <TextInput style={s.input} value={address} onChangeText={setAddress} />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Lat</Text>
          <TextInput style={s.input} value={lat} onChangeText={setLat} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Lng</Text>
          <TextInput style={s.input} value={lng} onChangeText={setLng} keyboardType="decimal-pad" />
        </View>
      </View>
      <TouchableOpacity onPress={usarMiUbicacion} style={s.btnGhost} activeOpacity={0.9}>
        <Ionicons name="locate" size={16} color="#111" />
        <Text style={s.btnGhostTxt}>Usar mi ubicación</Text>
      </TouchableOpacity>

      <Text style={s.label}>Teléfono</Text>
      <TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <Text style={s.label}>Foto (URL)</Text>
      <TextInput style={s.input} value={photoUrl} onChangeText={setPhotoUrl} autoCapitalize="none" />

      <Text style={s.label}>Website</Text>
      <TextInput style={s.input} value={website} onChangeText={setWebsite} autoCapitalize="none" />

      <Text style={s.label}>Descripción</Text>
      <TextInput style={[s.input, { minHeight: 80 }]} multiline value={descripcion} onChangeText={setDescripcion} />

      <Text style={s.label}>Servicios (chips)</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[s.input, { flex: 1 }]} value={servicioInput} onChangeText={setServicioInput} placeholder="agregar servicio…" />
        <TouchableOpacity onPress={addServicio} style={s.btnSmall} activeOpacity={0.9}>
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.btnSmallTxt}>Agregar</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {servicios.map((tag, i) => (
          <TouchableOpacity key={`${tag}-${i}`} onPress={() => removeServicio(tag)} style={chip.badge}>
            <Text style={chip.badgeTxt}>{tag} ×</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={s.label}>Reglamentos</Text>
      <TextInput style={[s.input, { minHeight: 80 }]} multiline value={reglamentos} onChangeText={setReglamentos} />

      <Text style={s.label}>Redes</Text>
      <TextInput style={s.input} value={redes.instagram} onChangeText={(v)=>setRedes(r=>({ ...r, instagram: v }))} placeholder="instagram" autoCapitalize="none" />
      <TextInput style={s.input} value={redes.facebook} onChangeText={(v)=>setRedes(r=>({ ...r, facebook: v }))} placeholder="facebook" autoCapitalize="none" />
      <TextInput style={s.input} value={redes.tiktok} onChangeText={(v)=>setRedes(r=>({ ...r, tiktok: v }))} placeholder="tiktok" autoCapitalize="none" />

      {/* Tipos */}
      <Text style={s.label}>Tipos de cancha</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        {TYPES.map(t => {
          const active = tipos.includes(t);
          return (
            <TouchableOpacity key={t} onPress={() => toggleTipo(t)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipTxt, active && s.chipTxtActive]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Canchas por tipo */}
      <Text style={s.label}>Canchas por tipo</Text>
      {TYPES.map(t => {
        if (!tipos.includes(t)) return null;
        const n = Number(canchas?.[t] || 0);
        return (
          <View key={`cx-${t}`} style={row.row}>
            <Text style={row.label}>{t}</Text>
            <TouchableOpacity onPress={() => stepCancha(t, -1)} style={row.step}><Text style={row.stepTxt}>-</Text></TouchableOpacity>
            <Text style={row.count}>{n}</Text>
            <TouchableOpacity onPress={() => stepCancha(t, +1)} style={row.step}><Text style={row.stepTxt}>+</Text></TouchableOpacity>
          </View>
        );
      })}

      {/* Horarios base por tipo */}
      <Text style={s.label}>Horarios base</Text>
      {TYPES.map(t => {
        if (!tipos.includes(t)) return null;
        const list = horariosBase?.[String(t)] || [];
        return (
          <View key={`hb-${t}`} style={{ marginBottom: 10 }}>
            <Text style={{ fontWeight: '800', color: '#111', marginBottom: 6 }}>Tipo {t}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {HOURS.map(h => {
                const active = list.includes(h);
                return (
                  <TouchableOpacity key={`${t}-${h}`} onPress={() => toggleHoraTipo(t, h)} style={[s.chip, active && s.chipActive]}>
                    <Text style={[s.chipTxt, active && s.chipTxtActive]}>{h}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}

      {/* Precio por tipo */}
      <Text style={s.label}>Precio por tipo</Text>
      {TYPES.map(t => {
        if (!tipos.includes(t)) return null;
        const val = priceByTipo?.[t] ?? '';
        return (
          <View key={`pr-${t}`} style={{ marginBottom: 8 }}>
            <Text style={{ fontWeight: '800', color: '#111', marginBottom: 4 }}>Tipo {t}</Text>
            <TextInput
              style={s.input}
              value={String(val)}
              onChangeText={(v)=>setPrecio(t, v)}
              keyboardType="numeric"
              placeholder="ej: 35000"
            />
          </View>
        );
      })}

      <TouchableOpacity
        onPress={onCreate}
        style={[s.btnPrimary, { opacity: canCreate ? 1 : 0.5 }]}
        activeOpacity={0.9}
        disabled={!canCreate}
      >
        <Ionicons name="save-outline" size={16} color="#fff" />
        <Text style={s.btnPrimaryTxt}>Crear</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 20, fontWeight: '900', color: '#111', marginBottom: 8 },
  label: { fontWeight: '800', marginTop: 8, marginBottom: 6, color: '#111' },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: Platform.select({ ios: 10, android: 8 }),
  },
  btnGhost: { marginTop: 8, flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingVertical: 10, justifyContent: 'center', backgroundColor: '#fff' },
  btnGhostTxt: { fontWeight: '800', color: '#111' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#0a7', borderColor: '#0a7' },
  chipTxt: { fontWeight: '900', color: '#111' },
  chipTxtActive: { color: '#fff' },
  btnSmall: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0a7', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  btnSmallTxt: { color: '#fff', fontWeight: '800' },
  btnPrimary: { marginTop: 12, backgroundColor: '#0a7', paddingVertical: 12, borderRadius: 10, alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center' },
  btnPrimaryTxt: { color: '#fff', fontWeight: '800' },
});

const chip = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: '#eef9f4', borderWidth: 1, borderColor: '#d7efe6' },
  badgeTxt: { color: '#0a7', fontWeight: '800' },
});

const row = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  label: { width: 26, textAlign: 'center', fontWeight: '900', color: '#111' },
  step: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  stepTxt: { fontWeight: '900', color: '#111', fontSize: 16 },
  count: { width: 36, textAlign: 'center', fontWeight: '900', color: '#111' },
});
