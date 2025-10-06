// src/isUser/screens/RecomendarScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function RecomendarScreen() {
  const link = 'https://expo.dev/%40matiasezramos/rn-firebase-auth'; // cambiá al definitivo

  const onShare = async () => {
    try {
      await Share.share({
        message: `Probá Yo Reservo ⚽️\n\nDescargá la app: ${link}`,
      });
    } catch (e) {
      Alert.alert('Compartir', String(e?.message || e));
    }
  };

  return (
    <View style={s.wrap}>
      <Ionicons name="share-social-outline" size={48} color="#0a7" />
      <Text style={s.h1}>Recomendá la app</Text>
      <Text style={s.p}>Si te gusta Yo Reservo, compartila con tus amigos y equipos.</Text>

      <TouchableOpacity style={s.btn} activeOpacity={0.9} onPress={onShare}>
        <Text style={s.btnTxt}>Compartir ahora</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  h1: { fontSize: 20, fontWeight: '900', color: '#111', marginTop: 10 },
  p: { marginTop: 6, color: '#555', textAlign: 'center', lineHeight: 20 },
  btn: {
    marginTop: 16, backgroundColor: '#0a7', paddingVertical: 12, paddingHorizontal: 16,
    borderRadius: 10,
  },
  btnTxt: { color: '#fff', fontWeight: '800' },
});
