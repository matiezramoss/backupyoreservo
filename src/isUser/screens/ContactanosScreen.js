// src/isUser/screens/ContactanosScreen.js
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const ACCENT = '#0a7';

export default function ContactanosScreen() {
  const email = 'somosqruta@gmail.com';
  const whatsapp = '+5493410000000'; // 👉 reemplazá con el tuyo

  const openMail = () => Linking.openURL(`mailto:${email}`);
  const openWhats = () =>
    Linking.openURL(
      `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
        'Hola, quería consultar por reservas 😊'
      )}`
    );

  // Animaciones (sin librerías)
  const fade = useRef(new Animated.Value(0)).current;           // pantalla
  const slide = useRef(new Animated.Value(20)).current;         // pantalla
  const cardFade = useRef(new Animated.Value(0)).current;       // tarjeta
  const cardSlide = useRef(new Animated.Value(12)).current;

  const mailFade = useRef(new Animated.Value(0)).current;       // botón mail
  const mailSlide = useRef(new Animated.Value(10)).current;
  const waFade = useRef(new Animated.Value(0)).current;         // botón whatsapp
  const waSlide = useRef(new Animated.Value(10)).current;

  const footerFade = useRef(new Animated.Value(0)).current;     // footer
  const footerSlide = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    // Secuencia de entrada sutil y escalonada
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(slide, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(cardFade, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(cardSlide, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.stagger(90, [
        Animated.parallel([
          Animated.timing(mailFade, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.timing(mailSlide, {
            toValue: 0,
            duration: 250,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(waFade, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.timing(waSlide, {
            toValue: 0,
            duration: 250,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.parallel([
        Animated.timing(footerFade, { toValue: 1, duration: 260, useNativeDriver: true }),
        Animated.timing(footerSlide, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [
    fade,
    slide,
    cardFade,
    cardSlide,
    mailFade,
    mailSlide,
    waFade,
    waSlide,
    footerFade,
    footerSlide,
  ]);

  // feedback táctil (micro-scale) para cada botón
  const usePressScale = () => {
    const scale = useRef(new Animated.Value(1)).current;
    const onPressIn = () =>
      Animated.spring(scale, {
        toValue: 0.98,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }).start();
    const onPressOut = () =>
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }).start();
    return { scale, onPressIn, onPressOut };
  };

  const mailAnim = usePressScale();
  const waAnim = usePressScale();

  return (
    <View style={s.bg}>
      {/* Capa de color suave (sin librerías) */}
      <View style={s.tint} />

      <Animated.View
        style={[
          s.container,
          { opacity: fade, transform: [{ translateY: slide }] },
        ]}
      >
        <Text style={s.h1}>Contactanos</Text>
        <Text style={s.subtitle}>
          Somos <Text style={s.bold}>YoReservo</Text>. Te ayudamos a encontrar y reservar canchas
          fácil y rápido ⚽.
        </Text>

        <Animated.View
          style={[
            s.card,
            { opacity: cardFade, transform: [{ translateY: cardSlide }] },
          ]}
        >
          {/* MAIL */}
          <Animated.View
            style={{
              opacity: mailFade,
              transform: [{ translateY: mailSlide }, { scale: mailAnim.scale }],
            }}
          >
            <TouchableOpacity
              style={[s.btn, s.btnMail]}
              activeOpacity={0.9}
              onPress={openMail}
              onPressIn={mailAnim.onPressIn}
              onPressOut={mailAnim.onPressOut}
            >
              <Ionicons name="mail-outline" size={22} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={s.btnTitle}>Correo electrónico</Text>
                <Text style={s.btnText}>{email}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </Animated.View>

          {/* WHATSAPP */}
          <Animated.View
            style={{
              opacity: waFade,
              transform: [{ translateY: waSlide }, { scale: waAnim.scale }],
            }}
          >
            <TouchableOpacity
              style={[s.btn, s.btnWhats]}
              activeOpacity={0.9}
              onPress={openWhats}
              onPressIn={waAnim.onPressIn}
              onPressOut={waAnim.onPressOut}
            >
              <Ionicons name="logo-whatsapp" size={22} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={s.btnTitle}>WhatsApp</Text>
                <Text style={s.btnText}>Chateá con nosotros</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[
            s.footerBox,
            { opacity: footerFade, transform: [{ translateY: footerSlide }] },
          ]}
        >
          <Text style={s.footerTitle}>¿Tenés un complejo?</Text>
          <Text style={s.footerText}>
            Escribinos y te ayudamos a sumarte a la app sin compromiso 💬
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#f8ffff' },
  // capa suave superior (simula un degradado sin libs)
  tint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#e8fbf4',
    opacity: 0.75,
  },

  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'flex-start',
  },

  h1: {
    fontSize: 26,
    fontWeight: '900',
    color: ACCENT,
    marginTop: Platform.select({ ios: 40, android: 20 }),
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  bold: { fontWeight: '900', color: ACCENT },

  card: {
    marginTop: 28,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(234,234,234,0.8)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    gap: 14,
  },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 12,
  },
  btnMail: {
    backgroundColor: '#3b82f6',
  },
  btnWhats: {
    backgroundColor: '#25D366',
  },
  btnTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  btnText: {
    color: '#fff',
    fontSize: 13,
    opacity: 0.9,
  },

  footerBox: {
    marginTop: 'auto',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginBottom: 25
  },
  footerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: ACCENT,
    marginBottom: 6,
  },
  footerText: {
    color: '#444',
    textAlign: 'center',
    lineHeight: 20,
  },
});
