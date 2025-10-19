// src/isUser/screens/TransferenciaScreen.js
import * as Clipboard from 'expo-clipboard';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthProvider';
import { db } from '../../services/firebase';

// Parámetros financieros según lo acordado
const DEPOSIT_PCT = 20;   // seña 20%
const COMMISSION_PCT = 8; // comisión 8%

function money(n) {
  const x = Number(n || 0);
  try { return `$${x.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`; }
  catch { return `$${x}`; }
}

export default function TransferenciaScreen({ route, navigation }) {
  const { user, profile } = useAuth();
  const {
    complejoId,
    name: complejoName,
    address,
    fecha, // YYYY-MM-DD
    hora,  // HH:mm
    tipo,  // ej: 5/6/7/11 o string
    priceNum, // total cancha
    // tu screen anterior manda 'modo' => 'senia' | 'total'
    modo = 'senia',
  } = route.params || {};

  const total = Number(priceNum) || 0;

  // Normalizamos tu "modo" a lógica interna
  const mode = useMemo(() => (modo === 'total' ? 'full' : 'deposit'), [modo]);

  const amounts = useMemo(() => {
    const commission = Math.round((total * COMMISSION_PCT) / 100);
    if (mode === 'full') {
      const base = total;
      const toPay = base + commission;
      return { base, commission, toPay };
    } else {
      const base = Math.round((total * DEPOSIT_PCT) / 100);
      const toPay = base + commission;
      return { base, commission, toPay };
    }
  }, [total, mode]);

  // 📌 Datos bancarios (EDITABLES por vos)
  const [alias] = useState('tu.alias.banco');
  const [cbu]   = useState('0000000000000000000000');
  const [bankName] = useState('Banco Ejemplo / MP');
  const [accountHolder] = useState('Nombre Apellido');
  const [dni] = useState('00.000.000');

  // 📞 WhatsApp obligatorio
  const [whatsApp, setWhatsApp] = useState('');
  const [note, setNote] = useState('');

  const displayName =
    user?.displayName ||
    profile?.fullName ||
    profile?.nombre ||
    profile?.displayName ||
    user?.email ||
    'Usuario';

  const canSend = String(whatsApp).trim().length >= 8;

  const copy = async (text, label) => {
    try {
      await Clipboard.setStringAsync(String(text || ''));
      Alert.alert('Copiado', `${label} copiado al portapapeles`);
    } catch {
      Alert.alert('Error', `No se pudo copiar ${label}.`);
    }
  };

  const onSubmitProof = async () => {
    if (!canSend) {
      Alert.alert('Faltan datos', 'Ingresá un WhatsApp válido para continuar.');
      return;
    }

    try {
      // checks/{doc} — queda "pending" para isCheck (webhook humano)
      await addDoc(collection(db, 'checks'), {
        userId: user?.uid,
        createdBy: user?.uid,
        createdAt: serverTimestamp(),

        // datos de la reserva
        complejoId: String(complejoId || ''),
        complejoName: String(complejoName || ''),
        address: String(address || ''),
        fecha: String(fecha || ''),
        hora: String(hora || ''),
        tipo: (typeof tipo === 'number' || typeof tipo === 'string') ? tipo : String(tipo || ''),

        // montos
        monto: Number(amounts?.toPay || 0),
        breakdown: {
          totalCancha: total,
          modalidad: mode,         // 'deposit' | 'full'
          deposito_pct: DEPOSIT_PCT,
          comision_pct: COMMISSION_PCT,
          base: amounts?.base || 0,
          comision: amounts?.commission || 0,
          a_transferir: amounts?.toPay || 0,
        },

        // identidad del usuario para que isCheck lo vea TODO
        createdByName: displayName,
        createdByEmail: user?.email || '',
        createdByPhone: String(whatsApp || ''),

        // opcional
        notes: note || null,

        // estado / canal
        estado: 'pending',
        channel: 'check',
      });

      Alert.alert('Enviado', 'Tu solicitud quedó PENDIENTE de verificación.');
      navigation.replace('MyBookings'); // ver su card amarilla en "Mis reservas"
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: 'padding', android: undefined })}
      style={{ flex: 1, backgroundColor: '#fff' }}
    >
      {/* 👇 Scroll vertical agregado */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.wrap}>
          <Text style={styles.h1}>Transferencia bancaria</Text>
          <Text style={styles.p}>
            {mode === 'full'
              ? 'Elegiste pagar el total + comisión.'
              : `Elegiste pagar la seña del ${DEPOSIT_PCT}% + comisión (${COMMISSION_PCT}%).`}
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>Detalle</Text>
            <Text style={styles.line}>Cancha: {complejoName || '—'}</Text>
            <Text style={styles.line}>Dirección: {address || '—'}</Text>
            <Text style={styles.line}>Fecha: {fecha || '—'} · Hora: {hora || '—'}</Text>
            <View style={styles.sep} />
            <Text style={styles.line}>Total de la cancha: {money(total)}</Text>
            <Text style={styles.line}>
              {mode === 'full' ? 'Total' : `Seña ${DEPOSIT_PCT}%`}: {money(amounts.base)}
            </Text>
            <Text style={styles.line}>Comisión {COMMISSION_PCT}%: {money(amounts.commission)}</Text>
            <Text style={[styles.line, styles.strong]}>A transferir: {money(amounts.toPay)}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Cuenta destino</Text>
            <Text style={styles.line}>Alias: {alias}</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={() => copy(alias, 'Alias')}>
              <Text style={styles.copyTxt}>Copiar ALIAS</Text>
            </TouchableOpacity>

            <View style={{ height: 8 }} />
            <Text style={styles.line}>CBU: {cbu}</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={() => copy(cbu, 'CBU')}>
              <Text style={styles.copyTxt}>Copiar CBU</Text>
            </TouchableOpacity>

            <View style={styles.sep} />
            <Text style={styles.small}>Nombre de la cuenta: {accountHolder}</Text>
            <Text style={styles.small}>Banco / Proveedor: {bankName}</Text>
            <Text style={styles.small}>DNI / CUIL: {dni}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Tus datos</Text>
            <Text style={styles.line}>A nombre de: {displayName}</Text>
            <Text style={styles.line}>Email: {user?.email || '—'}</Text>

            <View style={{ height: 8 }} />
            <Text style={styles.label}>WhatsApp (obligatorio)</Text>
            <TextInput
              value={whatsApp}
              onChangeText={setWhatsApp}
              placeholder="+54 9 341 123 4567"
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={[styles.label, { marginTop: 10 }]}>Nota (opcional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Dejá una aclaración si querés…"
              style={[styles.input, { height: 80 }]}
              multiline
            />
          </View>

          <TouchableOpacity
            onPress={onSubmitProof}
            disabled={!canSend}
            style={[styles.sendBtn, !canSend && { opacity: 0.5 }]}
          >
            <Text style={styles.sendTxt}>Ya aboné, enviar comprobante</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 24 },
  wrap: { flexGrow: 1, padding: 16, backgroundColor: '#fff' },
  h1: { fontSize: 20, fontWeight: '900', marginBottom: 6, color: '#111' },
  p: { color: '#555', marginBottom: 10 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
    marginBottom: 12,
  },
  label: { fontWeight: '800', marginBottom: 6, color: '#222' },
  line: { color: '#333', marginBottom: 4 },
  sep: { height: 10 },
  strong: { fontWeight: '900' },
  copyBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#0a7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 6,
  },
  copyTxt: { color: '#fff', fontWeight: '800' },
  small: { color: '#666', fontSize: 13, marginBottom: 2 },
  input: {
    borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 10, backgroundColor: '#fafafa',
  },
  sendBtn: {
    backgroundColor: '#0a7', paddingVertical: 14, borderRadius: 12,
    alignItems: 'center', marginTop: 8, marginBottom: 10,
  },
  sendTxt: { color: '#fff', fontWeight: '900' },
});
