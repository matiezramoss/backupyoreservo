import React, { useState } from 'react';
import { View, Text, Alert, TouchableOpacity } from 'react-native';
import FormTextInput from '../components/FormTextInput';
import PrimaryButton from '../components/PrimaryButton';
import { signIn, resetPassword, getAuthErrorMessage } from '../services/auth';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);
      await signIn({ email, password });
    } catch (e) {
      Alert.alert('Error al ingresar', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    try {
      if (!email) {
        Alert.alert('Recupero de contraseña', 'Ingresá tu email en el campo y volvé a tocar “Recuperar contraseña”.');
        return;
      }
      await resetPassword(email);
      Alert.alert(
        'Email enviado',
        'Te enviamos un enlace para restablecer tu contraseña. Revisá tu bandeja de entrada o Spam.'
      );
    } catch (e) {
      Alert.alert('No se pudo enviar el email', getAuthErrorMessage(e));
    }
  };

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '800', marginBottom: 16 }}>Ingresar</Text>
      <FormTextInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <FormTextInput label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />
      <PrimaryButton title={loading ? 'Ingresando...' : 'Entrar'} onPress={handleLogin} disabled={loading} />

      <TouchableOpacity onPress={handleReset} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center', textDecorationLine: 'underline' }}>Olvidé mi contraseña</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.replace('Register')} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center' }}>¿No tienes cuenta? Regístrate</Text>
      </TouchableOpacity>
    </View>
  );
}
