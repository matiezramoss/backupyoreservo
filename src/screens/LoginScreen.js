// // src/screens/LoginScreen.js
// import Ionicons from '@expo/vector-icons/Ionicons';
// import { useEffect, useState } from 'react';
// import {
//   Alert,
//   Image,
//   ImageBackground,
//   Linking,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View
// } from 'react-native';
// import PrimaryButton from '../components/PrimaryButton';
// import { getAuthErrorMessage, signIn } from '../services/auth';

// export default function LoginScreen({ navigation, route }) {
//   const [email, setEmail] = useState('');
//   const [pass, setPass] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [showPass, setShowPass] = useState(false); // 👁️ Nuevo estado

//   // 🔒 Ocultamos el header SOLO en Login
//   useEffect(() => {
//     const prev = navigation.getParent?.() || navigation;
//     prev?.setOptions?.({ headerShown: false });
//   }, [navigation]);

//   // Aviso al volver del registro
//   useEffect(() => {
//     const unsub = navigation.addListener('focus', () => {
//       if (route?.params?.justRegistered) {
//         Alert.alert('Usuario creado', 'Ya podés iniciar sesión.');
//         navigation.setParams({ justRegistered: undefined });
//       }
//     });
//     return unsub;
//   }, [navigation, route?.params?.justRegistered]);

//   const onSubmit = async () => {
//     try {
//       setLoading(true);
//       await signIn({ email: email.trim(), password: pass });
//     } catch (e) {
//       Alert.alert('No pudimos ingresar', getAuthErrorMessage(e));
//     } finally {
//       setLoading(false);
//     }
//   };

//   const openEmail = () => {
//     Linking.openURL('mailto:somosqruta@gmail.com');
//   };

//   return (
//     <ImageBackground
//       source={require('./bgImagen.jpg')}
//       resizeMode="cover"
//       style={styles.bg}
//     >
//       {/* Capa de color difuminada encima */}
//       <View style={styles.overlay} />

//       <View style={styles.container}>
//         {/* Logo */}
//         <Image
//           source={require('./logo.png')}
//           style={styles.logo}
//           resizeMode="contain"
//         />

//         {/* Tarjeta “glass-lite” del formulario */}
//         <View style={styles.formCard}>
//           <Text style={styles.label}>Email</Text>
//           <TextInput
//             value={email}
//             onChangeText={setEmail}
//             placeholder="tu@email.com"
//             placeholderTextColor="rgba(0,0,0,0.45)"
//             style={styles.input}
//             keyboardType="email-address"
//             autoCapitalize="none"
//             autoCorrect={false}
//             spellCheck={false}
//             textContentType="emailAddress"
//             autoComplete="email"
//           />

//           <Text style={styles.label}>Contraseña</Text>
//           <View style={{ position: 'relative' }}>
//             <TextInput
//               value={pass}
//               onChangeText={setPass}
//               placeholder="••••••••"
//               placeholderTextColor="rgba(0,0,0,0.45)"
//               style={[styles.input, { paddingRight: 40 }]} // espacio para el ícono
//               secureTextEntry={!showPass}
//               autoCapitalize="none"
//               autoCorrect={false}
//               spellCheck={false}
//               textContentType="password"
//               autoComplete="off"
//               marginBottom={12}
//             />
//             <TouchableOpacity
//               style={styles.eyeButton}
//               onPress={() => setShowPass(!showPass)}
//             >
//               <Ionicons
//                 name={showPass ? 'eye-off-outline' : 'eye-outline'}
//                 size={22}
//                 color="#555"
//               />
//             </TouchableOpacity>
//           </View>

//           <PrimaryButton
//             title={loading ? 'Ingresando…' : 'Entrar'}
//             onPress={onSubmit}
//             disabled={loading}
//             style={{
//               marginTop: 18,
//               backgroundColor: '#143A62', // HEX: #143A62 | RGB: rgb(20, 58, 98)
//             }}
//           />

//           <TouchableOpacity
//             style={{ marginTop: 14, alignSelf: 'center' }}
//             onPress={() => navigation.navigate('ResetPassword')}
//           >
//             <Text style={styles.linkPrimary}>¿Olvidaste tu contraseña?</Text>
//           </TouchableOpacity>

//           <View style={styles.ctaRow}>
//             <Text style={styles.ctaMuted}>¿No tenés cuenta?</Text>
//             <TouchableOpacity onPress={() => navigation.navigate('Register')}>
//               <Text style={styles.linkPrimary}>  Registrate</Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         {/* Contacto */}
//         <View style={styles.contactBox}>
//           <Text style={styles.contactTitle}>¿Querés sumar tu complejo?</Text>
//           <TouchableOpacity
//             style={styles.contactRow}
//             onPress={openEmail}
//             activeOpacity={0.8}
//           >
//             <Ionicons name="mail-outline" size={18} />
//             <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </ImageBackground>
//   );
// }

// const styles = StyleSheet.create({
//   bg: {
//     flex: 1,
//     justifyContent: 'center',
//   },
//   // 🎨 capa verde translúcida por encima del fondo
//   overlay: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(194, 194, 194, 0.63)', // verde “YoReservo”
//   },
//   container: {
//     flex: 1,
//     padding: 16,
//     justifyContent: 'flex-start',
//   },
//   logo: {
//     width: '84%',
//     height: 68,
//     alignSelf: 'center',
//     marginTop: 44,
//     marginBottom: 14,
//   },
//   formCard: {
//     backgroundColor: 'rgba(255,255,255,0.88)',
//     borderRadius: 16,
//     padding: 14,
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.55)',
//     shadowColor: '#000',
//     shadowOpacity: 0.12,
//     shadowRadius: 12,
//     shadowOffset: { width: 0, height: 6 },
//     elevation: 4,
//   },
//   label: { fontWeight: '700', marginTop: 10, marginBottom: 6, color: '#0c1b17' },
//   input: {
//     backgroundColor: 'rgba(255,255,255,0.92)',
//     borderWidth: 1,
//     borderColor: 'rgba(227,227,227,0.9)',
//     borderRadius: 10,
//     paddingHorizontal: 12,
//     paddingVertical: 12,
//     color: '#0d0d0d',
//   },
//   eyeButton: {
//     position: 'absolute',
//     right: 10,
//     top: 10,
//     padding: 4,
//   },
//   linkPrimary: { color: '#0a7', fontWeight: '800' },
//   ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
//   ctaMuted: { color: '#2b4240', fontWeight: '600' },
//   contactBox: {
//     marginTop: 'auto',
//     paddingTop: 16,
//     borderTopWidth: 1,
//     borderTopColor: 'rgba(255,255,255,0.55)',
//     alignItems: 'center',
//     marginBottom: 25,
//   },
//   contactTitle: {
//     fontSize: 14,
//     fontWeight: '800',
//     color: '#e9fffa',
//     marginBottom: 2,
//     textShadowColor: 'rgba(0,0,0,0.08)',
//     textShadowRadius: 6,
//     textShadowOffset: { width: 0, height: 1 },
//   },
//   contactRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 15 },
//   contactMail: { fontWeight: '700', marginTop: 2 },
// });

// src/screens/LoginScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, signIn } from '../services/auth';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail]   = useState('');
  const [pass, setPass]     = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // 🔒 Ocultamos el header SOLO en Login
  useEffect(() => {
    const prev = navigation.getParent?.() || navigation;
    prev?.setOptions?.({ headerShown: false });
  }, [navigation]);

  // Aviso al volver del registro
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 48 : 0}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ImageBackground
          source={require('./bgImagen.jpg')}
          resizeMode="cover"
          style={styles.bg}
        >
          {/* Capa de color difuminada encima */}
          <View style={styles.overlay} />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.container}>
              {/* Logo */}
              <Image
                source={require('./logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />

              {/* Tarjeta “glass-lite” del formulario */}
              <View style={styles.formCard}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="tu@email.com"
                  placeholderTextColor="rgba(0,0,0,0.45)"
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  textContentType="emailAddress"
                  autoComplete="email"
                  returnKeyType="next"
                />

                <Text style={styles.label}>Contraseña</Text>
                <View style={{ position: 'relative' }}>
                  <TextInput
                    value={pass}
                    onChangeText={setPass}
                    placeholder="••••••••"
                    placeholderTextColor="rgba(0,0,0,0.45)"
                    style={[styles.input, { paddingRight: 42 }]}
                    secureTextEntry={!showPass}
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    textContentType="password"
                    autoComplete="off"
                    marginBottom={12}
                    returnKeyType="done"
                    onSubmitEditing={onSubmit}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowPass((v) => !v)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    <Ionicons
                      name={showPass ? 'eye-off-outline' : 'eye-outline'}
                      size={22}
                      color="#555"
                    />
                  </TouchableOpacity>
                </View>

                <PrimaryButton
                  title={loading ? 'Ingresando…' : 'Entrar'}
                  onPress={onSubmit}
                  disabled={loading}
                  style={{
                    marginTop: 18,
                    backgroundColor: '#143A62', // HEX: #143A62
                  }}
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

              {/* Contacto */}
              <View style={styles.contactBox}>
                <Text style={styles.contactTitle}>¿Querés sumar tu complejo?</Text>
                <TouchableOpacity
                  style={styles.contactRow}
                  onPress={openEmail}
                  activeOpacity={0.8}
                >
                  <Ionicons name="mail-outline" size={18} />
                  <Text style={styles.contactMail}>somosqruta@gmail.com</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </ImageBackground>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const ACCENT = '#0a7';
const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: 'center',
  },
  // 🎨 capa translúcida por encima del fondo
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(194, 194, 194, 0.63)',
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    padding: 16,
    justifyContent: 'flex-start',
  },
  logo: {
    width: '84%',
    height: 68,
    alignSelf: 'center',
    marginTop: 44,
    marginBottom: 14,
  },

  // 📦 tarjeta “glass-lite”
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    // sombra suave
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },

  label: { fontWeight: '700', marginTop: 10, marginBottom: 6, color: '#0c1b17' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(227,227,227,0.9)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: '#0d0d0d',
  },
  eyeButton: {
    position: 'absolute',
    right: 10,
    top: 10,
    padding: 4,
  },
  linkPrimary: { color: ACCENT, fontWeight: '800' },
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  ctaMuted: { color: '#2b4240', fontWeight: '600' },

  // contacto
  contactBox: {
    marginTop: 'auto',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    marginBottom: 25,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#e9fffa',
    marginBottom: 2,
    textShadowColor: 'rgba(0,0,0,0.08)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 15 },
  contactMail: { fontWeight: '700', marginTop: 2 },
});
