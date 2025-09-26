// src/screens/LoginScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { signIn, getAuthErrorMessage } from '../services/auth';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail]   = useState('');
  const [pass, setPass]     = useState('');
  const [loading, setLoading] = useState(false);

  // 👇 si vengo de Register, muestro el modal acá
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      if (route?.params?.justRegistered) {
        Alert.alert('Usuario creado', 'Ya podés iniciar sesión.');
        navigation.setParams({ justRegistered: undefined });
      }
    });
    return unsub;
  }, [navigation, route?.params?.justRegistered]);

  const onSubmit = async () => {
    try {
      setLoading(true);
      await signIn({ email: email.trim(), password: pass });
      // onAuthStateChanged te lleva a las tabs
    } catch (e) {
      Alert.alert('No pudimos ingresar', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* <Text style={styles.title}>Ingresar</Text> */}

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
        value={pass}
        onChangeText={setPass}
        placeholder="••••••••"
        style={styles.input}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="password"
        autoComplete="off"
        marginBottom={12}
      />

      <PrimaryButton
        title={loading ? 'Ingresando…' : 'Entrar'}
        onPress={onSubmit}
        disabled={loading}
        style={{ marginTop: 18 }}
      />

      <TouchableOpacity
        style={{ marginTop: 14, alignSelf: 'center' }}
        onPress={() => navigation.navigate('ResetPassword')}
      >
        <Text style={styles.linkPrimary}>¿Olvidaste tu contraseña?</Text>
      </TouchableOpacity>

      <View style={styles.ctaRow}>
        <Text style={styles.ctaMuted}>¿No tenés cuenta?</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.linkPrimary}>  Registrate</Text>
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
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  ctaMuted: { color: '#555' },
});
