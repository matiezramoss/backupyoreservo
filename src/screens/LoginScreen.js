// src/screens/LoginScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, signIn } from '../services/auth';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail]   = useState('');
  const [pass, setPass]     = useState('');
  const [loading, setLoading] = useState(false);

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
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Logo de la app (no cambiamos layout, sólo lo añadimos arriba) */}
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
            <Ionicons name="mail-outline" size={18} color={ACCENT} marginBottom={15} />
            <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const ACCENT = '#287debeb';
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    // un pelín de padding extra solo en Android para evitar que el footer quede pegado
    paddingBottom: Platform.OS === 'android' ? 8 : 0,
    backgroundColor: '#fff',
  },
  container: { flex: 1, padding: 16, justifyContent: 'flex-start' },

  // logo arriba, sin alterar el resto
  logo: {
    width: '95%',
    height: 100,
    alignSelf: 'center',
    // position: 'relative',
    top: Platform.OS === 'android' ? 6 : -20,
    marginTop: Platform.OS === 'android' ? 4 : 8,
    marginBottom: 2,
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

  // bloque de contacto
  contactBox: {
    marginTop: 'auto',
    paddingTop: 14,
    paddingBottom: Platform.OS === 'android' ? 12 : 6, // separa del borde inferior
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
  },
  contactTitle: { fontSize: 14, fontWeight: '700', color: '#979595ff', marginBottom: 2 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 1, marginBottom: 10 },
  contactMail: { color: ACCENT, fontWeight: '700', marginBottom: 15 },
});
