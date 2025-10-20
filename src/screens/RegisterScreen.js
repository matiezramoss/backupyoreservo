// // src/screens/RegisterScreen.js
// import Ionicons from '@expo/vector-icons/Ionicons';
// import { useState } from 'react';
// import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// import PrimaryButton from '../components/PrimaryButton';
// import { getAuthErrorMessage, signUp } from '../services/auth';

// export default function RegisterScreen({ navigation }) {
//   const [firstName, setFirstName] = useState('');
//   const [lastName,  setLastName]  = useState('');
//   const [email,     setEmail]     = useState('');
//   const [pass1,     setPass1]     = useState('');
//   const [pass2,     setPass2]     = useState('');
//   const [loading,   setLoading]   = useState(false);
//   const [showPass1, setShowPass1] = useState(false);
//   const [showPass2, setShowPass2] = useState(false);

//   const MIN_PASS_LEN = 8;
//   const passTooShort = pass1 && pass1.length < MIN_PASS_LEN;

//   const onSubmit = async () => {
//     if (!firstName.trim() || !lastName.trim()) {
//       Alert.alert('Falta info', 'Completá nombre y apellido.');
//       return;
//     }
//     if (passTooShort) {
//       Alert.alert('Contraseña corta', `Debe tener al menos ${MIN_PASS_LEN} caracteres.`);
//       return;
//     }
//     if (pass1 !== pass2) {
//       Alert.alert('Ups', 'Las contraseñas no coinciden.');
//       return;
//     }

//     try {
//       setLoading(true);
//       const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();
//       await signUp({ email: email.trim(), password: pass1, displayName });
//       Alert.alert('Usuario creado', '¡Tu cuenta fue creada con éxito!');
//       navigation.replace('UserTabs');
//     } catch (e) {
//       Alert.alert('No pudimos registrar', getAuthErrorMessage(e));
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <Text style={styles.label}>Nombre</Text>
//       <TextInput
//         value={firstName}
//         onChangeText={setFirstName}
//         placeholder="Tu nombre"
//         style={styles.input}
//         autoCapitalize="words"
//       />

//       <Text style={styles.label}>Apellido</Text>
//       <TextInput
//         value={lastName}
//         onChangeText={setLastName}
//         placeholder="Tu apellido"
//         style={styles.input}
//         autoCapitalize="words"
//       />

//       <Text style={styles.label}>Email</Text>
//       <TextInput
//         value={email}
//         onChangeText={setEmail}
//         placeholder="tu@email.com"
//         style={styles.input}
//         keyboardType="email-address"
//         autoCapitalize="none"
//         autoCorrect={false}
//         spellCheck={false}
//         textContentType="emailAddress"
//         autoComplete="email"
//       />

//       <Text style={styles.label}>Contraseña</Text>
//       <View style={{ position: 'relative' }}>
//         <TextInput
//           value={pass1}
//           onChangeText={setPass1}
//           placeholder="••••••••"
//           style={[
//             styles.input,
//             { paddingRight: 40 },
//             passTooShort && { borderColor: 'red' },
//           ]}
//           secureTextEntry={!showPass1}
//           autoCapitalize="none"
//           autoCorrect={false}
//           spellCheck={false}
//           textContentType="oneTimeCode"
//           autoComplete="off"
//         />
//         <TouchableOpacity
//           style={styles.eyeButton}
//           onPress={() => setShowPass1(!showPass1)}
//         >
//           <Ionicons
//             name={showPass1 ? 'eye-off-outline' : 'eye-outline'}
//             size={22}
//             color="#555"
//           />
//         </TouchableOpacity>
//       </View>
//       {passTooShort && (
//         <Text style={styles.warning}>
//           Debe tener al menos {MIN_PASS_LEN} caracteres.
//         </Text>
//       )}

//       <Text style={styles.label}>Repetir contraseña</Text>
//       <View style={{ position: 'relative' }}>
//         <TextInput
//           value={pass2}
//           onChangeText={setPass2}
//           placeholder="••••••••"
//           style={[
//             styles.input,
//             { paddingRight: 40 },
//             pass2 && pass1 !== pass2 && { borderColor: 'red' },
//           ]}
//           secureTextEntry={!showPass2}
//           autoCapitalize="none"
//           autoCorrect={false}
//           spellCheck={false}
//           textContentType="oneTimeCode"
//           autoComplete="off"
//           marginBottom={12}
//         />
//         <TouchableOpacity
//           style={styles.eyeButton}
//           onPress={() => setShowPass2(!showPass2)}
//         >
//           <Ionicons
//             name={showPass2 ? 'eye-off-outline' : 'eye-outline'}
//             size={22}
//             color="#555"
//           />
//         </TouchableOpacity>
//       </View>
//       {pass2 && pass1 !== pass2 && (
//         <Text style={styles.warning}>Las contraseñas no coinciden.</Text>
//       )}

//       <PrimaryButton
//         title={loading ? 'Creando…' : 'Crear cuenta'}
//         onPress={onSubmit}
//         disabled={loading}
//         style={{ marginTop: 12 }}
//       />

//       <View style={styles.ctaRow}>
//         <Text style={styles.ctaMuted}>¿Ya tenés cuenta?</Text>
//         <TouchableOpacity onPress={() => navigation.replace('Login')}>
//           <Text style={styles.linkPrimary}>  Iniciá sesión</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const ACCENT = '#1877F2';
// const styles = StyleSheet.create({
//   container: { flex: 1, padding: 16 },
//   label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
//   input: {
//     backgroundColor: '#fff',
//     borderWidth: 1,
//     borderColor: '#e3e3e3',
//     borderRadius: 10,
//     paddingHorizontal: 12,
//     paddingVertical: 12,
//   },
//   eyeButton: {
//     position: 'absolute',
//     right: 10,
//     top: 10,
//     padding: 4,
//   },
//   warning: {
//     color: 'red',
//     fontSize: 13,
//     marginTop: 4,
//     marginBottom: -2,
//   },
//   linkPrimary: { color: ACCENT, fontWeight: '700' },
//   ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
//   ctaMuted: { color: '#555' },
// });

// src/screens/RegisterScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { getAuthErrorMessage, signUp } from '../services/auth';

export default function RegisterScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [email,     setEmail]     = useState('');
  const [pass1,     setPass1]     = useState('');
  const [pass2,     setPass2]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [showPass1, setShowPass1] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  const MIN_PASS_LEN = 8;
  const passTooShort = pass1 && pass1.length < MIN_PASS_LEN;

  const onSubmit = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Falta info', 'Completá nombre y apellido.');
      return;
    }
    if (passTooShort) {
      Alert.alert('Contraseña corta', `Debe tener al menos ${MIN_PASS_LEN} caracteres.`);
      return;
    }
    if (pass1 !== pass2) {
      Alert.alert('Ups', 'Las contraseñas no coinciden.');
      return;
    }

    try {
      setLoading(true);
      const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();
      await signUp({ email: email.trim(), password: pass1, displayName });
      Alert.alert('Usuario creado', '¡Tu cuenta fue creada con éxito!');
      navigation.replace('UserTabs');
    } catch (e) {
      Alert.alert('No pudimos registrar', getAuthErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0} // ajustá si tu header cambia
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <Text style={styles.label}>Nombre</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Tu nombre"
              style={styles.input}
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Text style={styles.label}>Apellido</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              placeholder="Tu apellido"
              style={styles.input}
              autoCapitalize="words"
              returnKeyType="next"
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
              returnKeyType="next"
            />

            <Text style={styles.label}>Contraseña</Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                value={pass1}
                onChangeText={setPass1}
                placeholder="••••••••"
                style={[
                  styles.input,
                  { paddingRight: 40 },
                  passTooShort && { borderColor: 'red' },
                ]}
                secureTextEntry={!showPass1}
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                textContentType="oneTimeCode"
                autoComplete="off"
                returnKeyType="next"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPass1(!showPass1)}
              >
                <Ionicons
                  name={showPass1 ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color="#555"
                />
              </TouchableOpacity>
            </View>
            {passTooShort && (
              <Text style={styles.warning}>
                Debe tener al menos {MIN_PASS_LEN} caracteres.
              </Text>
            )}

            <Text style={styles.label}>Repetir contraseña</Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                value={pass2}
                onChangeText={setPass2}
                placeholder="••••••••"
                style={[
                  styles.input,
                  { paddingRight: 40 },
                  pass2 && pass1 !== pass2 && { borderColor: 'red' },
                ]}
                secureTextEntry={!showPass2}
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                textContentType="oneTimeCode"
                autoComplete="off"
                marginBottom={12}
                returnKeyType="done"
                onSubmitEditing={onSubmit}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPass2(!showPass2)}
              >
                <Ionicons
                  name={showPass2 ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color="#555"
                />
              </TouchableOpacity>
            </View>
            {pass2 && pass1 !== pass2 && (
              <Text style={styles.warning}>Las contraseñas no coinciden.</Text>
            )}

            <PrimaryButton
              title={loading ? 'Creando…' : 'Crear cuenta'}
              onPress={onSubmit}
              disabled={loading}
              style={{ marginTop: 12, marginBottom: 24 }}
            />

            <View style={styles.ctaRow}>
              <Text style={styles.ctaMuted}>¿Ya tenés cuenta?</Text>
              <TouchableOpacity onPress={() => navigation.replace('Login')}>
                <Text style={styles.linkPrimary}>  Iniciá sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const ACCENT = '#1877F2';
const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  container: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  label: { fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  eyeButton: {
    position: 'absolute',
    right: 10,
    top: 10,
    padding: 4,
  },
  warning: {
    color: 'red',
    fontSize: 13,
    marginTop: 4,
    marginBottom: -2,
  },
  linkPrimary: { color: ACCENT, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  ctaMuted: { color: '#555' },
});
