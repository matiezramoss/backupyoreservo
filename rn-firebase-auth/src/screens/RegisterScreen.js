// src/screens/RegisterScreen.js
import React, { useState } from 'react';
import { View, Text, Alert, TouchableOpacity } from 'react-native';
import FormTextInput from '../components/FormTextInput';
import PrimaryButton from '../components/PrimaryButton';
import { signUp, getAuthErrorMessage } from '../services/auth';

export default function RegisterScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);
      const displayName = `${firstName.trim()} ${lastName.trim()}`;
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

      <FormTextInput
        label="Nombre"
        placeholder="Tu nombre"
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
      />

      <FormTextInput
        label="Apellido"
        placeholder="Tu apellido"
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
      />

      <FormTextInput
        label="Email"
        placeholder="tucorreo@email.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <FormTextInput
        label="Contraseña"
        placeholder="••••••••"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      <FormTextInput
        label="Confirmar contraseña"
        placeholder="Repite la contraseña"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />

      <PrimaryButton
        title={loading ? 'Creando...' : 'Registrarme'}
        onPress={handleRegister}
        disabled={loading}
      />

      <TouchableOpacity onPress={() => navigation.replace('Login')} style={{ marginTop: 12 }}>
        <Text style={{ textAlign: 'center' }}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </View>
  );
}
