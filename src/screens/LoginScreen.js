// src/screens/LoginScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Alert, Image, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, signIn } from '../services/auth';


export default function LoginScreen({ navigation, route }) {
  const [email, setEmail]   = useState('');
  const [pass, setPass]     = useState('');
  const [loading, setLoading] = useState(false);

  // 🔒 Ocultamos el header SOLO en Login para evitar la franja superior
  useEffect(() => {
    const prev = navigation.getParent?.() || navigation;
    const restore = prev?.setOptions?.({ headerShown: false });
    return () => {
      // cuando salís de Login no tocamos nada más
    };
  }, [navigation]);

  // si vengo de Register, muestro el modal acá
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

  const openEmail = () => {
    Linking.openURL('mailto:somosqruta@gmail.com');
  };

  return (
    <View style={styles.container}>
      {/* Logo de la app */}
      <Image
        source={require('./logo.png')}
        style={styles.logo}
        resizeMode="contain"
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

      {/* Bloque de contacto al pie */}
      <View style={styles.contactBox}>
        <Text style={styles.contactTitle}>¿Querés sumar tu complejo?</Text>
        <TouchableOpacity style={styles.contactRow} onPress={openEmail} activeOpacity={0.8}>
          <Ionicons name="mail-outline" size={18} color={ACCENT} />
          <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const ACCENT = '#287debeb';
const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: 'flex-start', backgroundColor: '#fff' },

  // Logo arriba
  logo: {
    width: '88%',
    height: 64,
    alignSelf: 'center',
    marginTop: 45,
    marginBottom: 10,
  },

  label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#e3e3e3',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
  },
  linkPrimary: { color: ACCENT, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  ctaMuted: { color: '#555' },

  // contacto
  contactBox: {
    marginTop: 'auto',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
    marginBottom: 20,
  },
  contactTitle: { fontSize: 14, fontWeight: '700', color: '#979595ff', marginBottom: 0 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 1, marginBottom: 20 },
  contactMail: { color: ACCENT, fontWeight: '700', marginLeft: 4, marginBottom: 2
   },
});
