// src/isUser/screens/TransferenciaScreen.js
import * as Clipboard from 'expo-clipboard';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

const money = (n) => {
  const x = Number(n || 0);
  try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
  catch { return `$${x}`; }
};

export default function TransferenciaScreen({ route, navigation }) {
  // Defensa ante route indefinido
  const params = route?.params || {};
  const {
    complejoId, name, address, fecha, hora, tipo, priceNum, modo, // 'senia' | 'total'
  } = params;

  const totalCancha = Number(priceNum) || 0;
  const comisionPct = 8;

  // Comisión: max(8% del total, $3000)
  const comision = useMemo(() => {
    const pct = Math.round(totalCancha * (comisionPct / 100));
    return Math.max(pct, 3000);
  }, [totalCancha]);

  // Seña base 20% del total
  const seniaBase = useMemo(() => Math.round(totalCancha * 0.20), [totalCancha]);

  const aTransferir = useMemo(() => {
    if (modo === 'senia') return Math.round(seniaBase + comision);
    return Math.round(totalCancha + comision);
  }, [modo, seniaBase, comision, totalCancha]);

  const breakdown = useMemo(() => {
    return {
      modalidad: modo === 'senia' ? 'deposito' : 'full',
      totalCancha,
      comision_pct: comisionPct,
      comision,
      deposito_pct: 20,
      base: modo === 'senia' ? seniaBase : totalCancha,
      total_a_transferir: aTransferir,
    };
  }, [modo, totalCancha, comision, seniaBase, aTransferir]);

  // 💳 Datos fijos de la cuenta (actualizá estos datos reales)
  const ALIAS = 'mi.alias.cuenta';
  const CBU = '0000000000000000000000';
  const CUENTA_DE = 'Banco Nación'; // Ej: BBVA, MP, Banco Nación, etc.
  const TITULAR = 'Pepito Pérez';
  const CUIL = '20-22302033-2';

  const { user, profile } = useAuth();
  const [whatsapp, setWhatsapp] = useState('');
  const [nota, setNota] = useState('');

  const canSend = useMemo(() => {
    const clean = String(whatsapp || '').replace(/\D+/g, '');
    return clean.length >= 8; // requisito básico
  }, [whatsapp]);

  const copy = async (txt, label) => {
    try {
      await Clipboard.setStringAsync(String(txt));
      Alert.alert('Copiado', `${label} copiado al portapapeles`);
    } catch (e) {
      Alert.alert('Error', 'No se pudo copiar');
    }
  };

  const enviarSolicitud = async () => {
    if (!canSend) {
      Alert.alert('WhatsApp', 'Ingresá tu número de WhatsApp para continuar.');
      return;
    }
    try {
      const cleanWsp = String(whatsapp || '').trim();

      const docData = {
        // Identificación del creador
        userId: user?.uid || '',
        createdBy: user?.uid || '',
        createdAt: serverTimestamp(),
        createdByName: profile?.displayName || profile?.fullName || user?.displayName || '—',
        createdByEmail: user?.email || '—',
        createdByPhone: cleanWsp,

        // Reserva/Complejo
        complejoId: complejoId || '',
        complejoName: name || '',
        address: address || '',
        fecha: fecha || '',
        hora: hora || '',
        tipo: typeof tipo === 'number' ? tipo : String(tipo || ''),

        // Importes
        monto: aTransferir,
        breakdown,

        // Estado y canal
        estado: 'pending',
        channel: 'check',

        // Evidencia / notas
        evidenciaUrls: [],
        evidenciaType: null,
        notes: nota || '',
      };

      await addDoc(collection(db, 'checks'), docData);

      Alert.alert('Listo', 'Enviamos tu comprobante para verificación. Te avisaremos cuando se confirme.');
      navigation.replace('MyBookings'); // te lleva a "Mis reservas" con la card PENDIENTE visible
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.h}>Transferencia bancaria</Text>
      <Text style={styles.line}>Complejo: {name || '—'}</Text>
      <Text style={styles.line}>Dirección: {address || '—'}</Text>
      <Text style={styles.line}>Fecha: {fecha || '—'} · Hora: {hora || '—'}</Text>
      <Text style={styles.line}>Tipo: F{tipo ?? '—'}</Text>

      <View style={styles.card}>
        <Text style={styles.h2}>Datos de la cuenta</Text>

        <View style={styles.rowBetween}>
          <Text style={styles.kvKey}>Alias</Text>
          <Text style={styles.kvVal}>{ALIAS}</Text>
        </View>
        <TouchableOpacity onPress={() => copy(ALIAS, 'Alias')} style={styles.copyBtn}>
          <Text style={styles.copyTxt}>Copiar Alias</Text>
        </TouchableOpacity>

        <View style={[styles.rowBetween, { marginTop: 10 }]}>
          <Text style={styles.kvKey}>CBU</Text>
          <Text style={styles.kvVal}>{CBU}</Text>
        </View>
        <TouchableOpacity onPress={() => copy(CBU, 'CBU')} style={styles.copyBtn}>
          <Text style={styles.copyTxt}>Copiar CBU</Text>
        </TouchableOpacity>

        <View style={{ height: 10 }} />

        <Text style={styles.lineSmall}>Nombre de la cuenta: {TITULAR}</Text>
        <Text style={styles.lineSmall}>Cuenta de: {CUENTA_DE}</Text>
        <Text style={styles.lineSmall}>DNI / CUIL: {CUIL}</Text>
      </View>

<View style={styles.card}>
  <Text style={styles.h2}>Resumen de pago</Text>

  {/* Total cancha + comisión incluida */}
  <Text style={styles.lineSmall}>
    Cancha (incluye gastos de gestión): {money(totalCancha + comision)}
  </Text>

  <Text style={[styles.lineSmall, { marginTop: 2 }]}>
    {modo === 'senia'
      ? `Reserva anticipada: ${money(aTransferir)}`
      : `Pago total: ${money(aTransferir)}`}
  </Text>

  <Text style={[styles.lineSmall, { color: '#555', marginTop: 6, fontStyle: 'italic' }]}>
    El monto indicado incluye todos los cargos administrativos.
  </Text>
</View>


      <View style={styles.card}>
        <Text style={styles.h2}>Tu WhatsApp (obligatorio)</Text>
        <TextInput
          value={whatsapp}
          onChangeText={setWhatsapp}
          placeholder="Ej: 3416123456"
          keyboardType="phone-pad"
          style={styles.input}
        />
        <Text style={styles.h2} >Nota (opcional)</Text>
        <TextInput
          value={nota}
          onChangeText={setNota}
          placeholder="Dejanos un comentario (opcional)"
          style={[styles.input, { height: 80 }]}
          multiline
        />
      </View>

      <TouchableOpacity
        disabled={!canSend}
        onPress={enviarSolicitud}
        style={[styles.mainBtn, { opacity: canSend ? 1 : 0.5 }]}
      >
        <Text style={styles.mainBtnTxt}>Ya aboné</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 16, paddingBottom: 32 },
  h: { fontSize: 18, fontWeight: '900', marginBottom: 6, color: '#111' },
  h2: { fontSize: 16, fontWeight: '800', marginBottom: 8, color: '#111' },
  line: { color: '#333', marginBottom: 4 },
  lineSmall: { color: '#333', marginBottom: 4, fontSize: 13 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#eee',
    borderRadius: 12, padding: 12, marginTop: 12,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kvKey: { color: '#666', fontWeight: '700' },
  kvVal: { color: '#111', fontWeight: '800' },
  copyBtn: {
    marginTop: 6, alignSelf: 'flex-start',
    backgroundColor: '#f2f2f2', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8,
  },
  copyTxt: { fontWeight: '800', color: '#111' },
  input: {
    marginTop: 8,
    borderWidth: 1, borderColor: '#ddd', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  mainBtn: {
    marginTop: 16,
    backgroundColor: '#0a7', borderRadius: 10,
    paddingVertical: 14, alignItems: 'center',
  },
  mainBtnTxt: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
