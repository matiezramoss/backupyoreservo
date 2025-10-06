// src/isUser/screens/PadelComingSoonScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

export default function PadelComingSoonScreen() {
  return (
    <View style={s.center}>
      <Ionicons name="tennisball-outline" size={48} color="#0a7" />
      <Text style={s.h1}>¡Próximamente pádel!</Text>
      <Text style={s.p}>
        Estamos sumando complejos de pádel. Muy pronto vas a poder reservar tus turnos desde la app.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  h1: { fontSize: 20, fontWeight: '900', color: '#111', marginTop: 10 },
  p: { marginTop: 6, color: '#555', textAlign: 'center', lineHeight: 20 },
});
