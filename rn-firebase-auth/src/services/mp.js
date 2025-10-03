// src/services/mp.js
// export const MP_BASE_URL = 'https://futbol-mp-backend.onrender.com';
export const MP_BASE_URL = process.env.EXPO_PUBLIC_MP_BASE_URL;
if (!MP_BASE_URL) {
  console.error("⚠️ Config faltante: EXPO_PUBLIC_MP_BASE_URL no está definido");
}
