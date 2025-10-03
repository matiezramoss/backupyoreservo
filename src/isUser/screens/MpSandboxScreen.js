// src/isUser/screens/MpSandboxScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { mpCreatePreference } from '../../services/mpClient';

/**
 * Pantalla mínima para probar Mercado Pago (sandbox).
 * Crea la preferencia en tu backend de Render y abre el
 * sandbox_init_point en el navegador del dispositivo.
 */
export default function MpSandboxScreen() {
  const [loading, setLoading] = useState(false);

  const handlePagar = async () => {
    try {
      setLoading(true);

      // Creamos la preferencia. Podés pasar tu external_reference real si querés.
      const pref = await mpCreatePreference({
        title: 'Reserva cancha 5',
        quantity: 1,
        unit_price: 2000,
        external_reference: `test-${Date.now()}`,
        payer: { email: 'test_user_123456@testuser.com' }, // usuario de prueba
      });

      // En sandbox, usá siempre sandbox_init_point para testear
      const url = pref.sandbox_init_point || pref.init_point;
      if (!url) {
        Alert.alert('Error', 'El backend no devolvió un init_point válido.');
        return;
      }

      await WebBrowser.openBrowserAsync(url);
    } catch (e) {
      Alert.alert('Error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.container}>
      <Text style={s.title}>Pago de prueba</Text>
      <Text style={s.subtitle}>
        Esto crea una preferencia en tu backend de Render y abre el Checkout de MP (sandbox).
        Usá las tarjetas de prueba de Mercado Pago para completar el flujo.
      </Text>

      <TouchableOpacity
        onPress={handlePagar}
        disabled={loading}
        style={[s.btn, loading && { opacity: 0.6 }]}
        activeOpacity={0.85}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Pagar en sandbox</Text>}
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '900', textAlign: 'center', color: '#111' },
  subtitle: { fontSize: 14, color: '#444', textAlign: 'center' },
  btn: {
    alignSelf: 'center',
    backgroundColor: '#2aa26d',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 220,
    alignItems: 'center',
  },
  btnTxt: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
