import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const LOGO = require('./logo.png');

export default function SplashScreen() {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale   = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Total ~3000 ms
    Animated.sequence([
      // 0 → 1.2s: fade-in + overshoot a 1.1
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.1,
          duration: 1200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // 1.2s → 1.5s: settle a 1.0
      Animated.timing(scale, {
        toValue: 1.0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // 1.5s → 2.4s: pausa breve
      Animated.delay(900),
      // 2.4s → 3.0s: fade-out
      Animated.timing(opacity, {
        toValue: 0,
        duration: 600,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  return (
    <View style={styles.container}>
      <Animated.Image
        source={LOGO}
        resizeMode="contain"
        style={[styles.logo, { opacity, transform: [{ scale }] }]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            opacity: opacity.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
            transform: [{
              scale: scale.interpolate({ inputRange: [0.9, 1.1], outputRange: [0.95, 1.15] }),
            }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000', // o '#0a7' si lo querés verde
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '72%',
    height: Platform.select({ ios: 92, android: 96 }),
  },
  glow: {
    position: 'absolute',
    width: '60%',
    height: 10,
    bottom: '38%',
    borderRadius: 999,
    backgroundColor: '#0a7',
    opacity: 0.25,
  },
});
