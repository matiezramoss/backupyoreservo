// src/screens/RegisterScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { signUp, getAuthErrorMessage } from '../services/auth';

export default function RegisterScreen({ navigation }) {
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [repass, setRepass] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (pass !== repass) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }
    try {
      setLoading(true);
      await signUp({
        email: email.trim(),
        password: pass,
        displayName: `${nombre} ${apellido}`.trim(),
      });
      Alert.alert('¡Usuario creado!', 'Ya podés iniciar sesión.');
      navigation.replace('Login');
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
        value={nombre}
        onChangeText={setNombre}
        placeholder="Tu nombre"
        style={styles.input}
      />

      <Text style={styles.label}>Apellido</Text>
      <TextInput
        value={apellido}
        onChangeText={setApellido}
        placeholder="Tu apellido"
        style={styles.input}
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
        value={pass}
        onChangeText={setPass}
        placeholder="••••••••"
        style={styles.input}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="oneTimeCode"
        autoComplete="off"
      />

      <Text style={styles.label}>Repetir contraseña</Text>
      <TextInput
        value={repass}
        onChangeText={setRepass}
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

      {/* CTA tipo Facebook */}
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
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  ctaMuted: { color: '#555' },
});
