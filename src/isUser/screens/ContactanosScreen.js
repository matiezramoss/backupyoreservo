// src/isUser/screens/ContactanosScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const ACCENT = '#0a7';

export default function ContactanosScreen() {
  const email = 'somosqruta@gmail.com';
  const whatsapp = '+5493410000000'; // 👉 cambiá por tu número real con código país

  const openMail = () => Linking.openURL(`mailto:${email}`);
  const openWhats = () =>
    Linking.openURL(`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Hola, quería consultar por reservas 😊')}`);

  return (
    <View style={s.wrap}>
      <Text style={s.h1}>Contactanos</Text>
      <Text style={s.p}>
        Somos <Text style={{ fontWeight: '800' }}>Yo Reservo</Text>. Te ayudamos a encontrar y reservar canchas fácil y rápido.
      </Text>

      <View style={s.card}>
        <TouchableOpacity style={s.row} onPress={openMail} activeOpacity={0.85}>
          <Ionicons name="mail-outline" size={18} color={ACCENT} />
          <Text style={s.link}>{email}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.row} onPress={openWhats} activeOpacity={0.85}>
          <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
          <Text style={[s.link, { color: '#25D366' }]}>WhatsApp</Text>
        </TouchableOpacity>
      </View>

      <Text style={[s.p, { marginTop: 14 }]}>
        ¿Tenés un complejo y querés sumarlo? Escribinos, te asesoramos sin compromiso.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  h1: { fontSize: 22, fontWeight: '900', color: '#0a7' },
  p: { marginTop: 8, color: '#333', lineHeight: 20 },
  card: {
    marginTop: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
    gap: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { color: ACCENT, fontWeight: '800' },
});
