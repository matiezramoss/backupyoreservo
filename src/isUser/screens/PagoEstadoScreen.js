// src/isUser/screens/PagoEstadoScreen.js
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PagoEstadoScreen({ navigation }) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="large" />
      <Text style={styles.title}>Verificando pago…</Text>
      <Text style={styles.text}>
        Si el pago fue aprobado, vas a ver tu reserva confirmada en la app.
      </Text>

      <TouchableOpacity
        style={styles.btn}
        onPress={() => navigation.navigate('UserTabs', { screen: 'Disponibilidad' })}
        activeOpacity={0.9}
      >
        <Text style={styles.btnText}>Volver a reservar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { marginTop: 18, fontSize: 20, fontWeight: '800', color: '#0a7', textAlign: 'center' },
  text: { marginTop: 8, color: '#555', textAlign: 'center' },
  btn: {
    marginTop: 20,
    backgroundColor: '#0a7',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
