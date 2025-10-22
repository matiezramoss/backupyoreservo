// src/screens/ResetPasswordScreen.js
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { resetPassword } from '../services/auth';

export default function ResetPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      await resetPassword(email.trim());
      Alert.alert('Listo', 'Te enviamos un correo para restablecer tu contraseña.');
    } catch (e) {
      Alert.alert('Ups', e?.message ?? 'No pudimos enviar el correo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {/* <Text style={styles.title}>Recuperar contraseña</Text> */}
      <Text style={styles.help}>
        Escribí tu email y te enviaremos un enlace para restablecerla.
      </Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="yoreservo@gmail.com"
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        textContentType="emailAddress"
        autoComplete="email"
        marginBottom={15}
      />

      <PrimaryButton
        title={loading ? 'Enviando…' : 'Enviar correo'}
        onPress={onSubmit}
        disabled={loading}
        style={{ marginTop: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  help: { color: '#666', marginBottom: 12 },
  label: { fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#e3e3e3',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
  },
});