import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { signIn, getAuthErrorMessage } from '../services/auth';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      await signIn({ email: email.trim(), password: pass });
      // AuthProvider redirige a UserStack automáticamente
    } catch (e) {
      Alert.alert('Error', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ingresar</Text>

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
        textContentType="username"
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
        textContentType="password"     // 👈 evita el amarillo (no OTP)
        autoComplete="password"
      />

      <PrimaryButton
        title={loading ? 'Ingresando…' : 'Entrar'}
        onPress={onSubmit}
        disabled={loading}
        style={{ marginTop: 12 }}
      />

      <Text
        onPress={() => navigation.navigate('Register')}
        style={{ textAlign: 'center', marginTop: 12, color: '#0a7', fontWeight: '700' }}
      >
        ¿No tienes cuenta? Regístrate
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 16 },
  label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});
