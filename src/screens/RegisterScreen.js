import React, { useState } from 'react';
import { View, Text, Alert, TouchableOpacity } from 'react-native';
import FormTextInput from '../components/FormTextInput';
import PrimaryButton from '../components/PrimaryButton';
import { signUp, getAuthErrorMessage } from '../services/auth';

export default function RegisterScreen({ navigation }) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      setLoading(true);
      await signUp({ email, password, displayName });
      // AuthProvider redirige a Home
    } catch (e) {
      Alert.alert('Error al crear cuenta', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '800', marginBottom: 16 }}>Crear cuenta</Text>
      <FormTextInput label="Nombre" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />
      <FormTextInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <FormTextInput label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />

      <PrimaryButton title={loading ? 'Creando...' : 'Registrarme'} onPress={handleRegister} disabled={loading} />

      <TouchableOpacity onPress={() => navigation.replace('Login')} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center' }}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </View>
  );
}
