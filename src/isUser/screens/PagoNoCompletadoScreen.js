// src/isUser/screens/PagoNoCompletadoScreen.js
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PagoNoCompletadoScreen({ navigation }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Pago no completado</Text>
      <Text style={styles.text}>
        Saliste del proceso de pago antes de finalizar. No se realizó ninguna reserva.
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
  title: { fontSize: 24, fontWeight: '800', color: '#E67E22', textAlign: 'center' },
  text: { marginTop: 10, color: '#555', textAlign: 'center' },
  btn: {
    marginTop: 22,
    backgroundColor: '#0a7',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
