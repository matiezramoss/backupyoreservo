import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { resetPassword, getAuthErrorMessage } from '../services/auth';

export default function ResetPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const onSend = async () => {
    if (!email.trim()) {
      Alert.alert('Falta email', 'Ingresá tu email.');
      return;
    }
    try {
      setLoading(true);
      await resetPassword(email.trim());
      Alert.alert(
        'Revisá tu correo',
        'Te enviamos un email con instrucciones para restablecer la contraseña.'
      );
    } catch (e) {
      Alert.alert('No pudimos enviar el email', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={styles.title}>Recuperar contraseña</Text>
      <Text style={{ color: '#555', marginBottom: 12 }}>
        Escribí tu email y te enviaremos un enlace para restablecerla.
      </Text>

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

      <PrimaryButton
        title={loading ? 'Enviando…' : 'Enviar correo'}
        onPress={onSend}
        disabled={loading}
        style={{ marginTop: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  label: { fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#e3e3e3',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
  },
});
