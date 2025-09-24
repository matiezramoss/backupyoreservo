import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PrimaryButton from '../components/PrimaryButton';
import { signUp, getAuthErrorMessage } from '../services/auth';

export default function RegisterScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [email,     setEmail]     = useState('');
  const [pass1,     setPass1]     = useState('');
  const [pass2,     setPass2]     = useState('');
  const [loading,   setLoading]   = useState(false);

  const onSubmit = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Falta info', 'Completá nombre y apellido.');
      return;
    }
    if (pass1 !== pass2) {
      Alert.alert('Ups', 'Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);
      const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();

      await signUp({ email: email.trim(), password: pass1, displayName });

      // ⚑ Dejamos una banderita para mostrar el modal en UserTabs
      await AsyncStorage.setItem('WELCOME_JUST_SIGNED_UP', '1');

      // No navegamos ni deslogueamos. onAuthStateChanged te lleva al flujo de usuario.
      // No mostramos alerta acá: el modal aparece ya dentro del app.
    } catch (e) {
      Alert.alert('No pudimos registrar', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crear cuenta</Text>

      <Text style={styles.label}>Nombre</Text>
      <TextInput
        value={firstName}
        onChangeText={setFirstName}
        placeholder="Tu nombre"
        style={styles.input}
        autoCapitalize="words"
      />

      <Text style={styles.label}>Apellido</Text>
      <TextInput
        value={lastName}
        onChangeText={setLastName}
        placeholder="Tu apellido"
        style={styles.input}
        autoCapitalize="words"
      />

      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="tu@email.com"
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="emailAddress"
        autoComplete="email"
      />

      <Text style={styles.label}>Contraseña</Text>
      <TextInput
        value={pass1}
        onChangeText={setPass1}
        placeholder="••••••••"
        style={styles.input}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        // estos dos ayudan a que iOS no sugiera “Strong Password”
        textContentType="oneTimeCode"
        autoComplete="off"
      />

      <Text style={styles.label}>Repetir contraseña</Text>
      <TextInput
        value={pass2}
        onChangeText={setPass2}
        placeholder="••••••••"
        style={styles.input}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="oneTimeCode"
        autoComplete="off"
      />

      <PrimaryButton
        title={loading ? 'Creando…' : 'Crear cuenta'}
        onPress={onSubmit}
        disabled={loading}
        style={{ marginTop: 12 }}
      />

      <View style={styles.ctaRow}>
        <Text style={styles.ctaMuted}>¿Ya tenés cuenta?</Text>
        <TouchableOpacity onPress={() => navigation.replace('Login')}>
          <Text style={styles.linkPrimary}>  Iniciá sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const ACCENT = '#1877F2';
const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 16 },
  label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#e3e3e3',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
  },
  linkPrimary: { color: ACCENT, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  ctaMuted: { color: '#555' },
});
