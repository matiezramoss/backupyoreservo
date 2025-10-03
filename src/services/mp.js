// src/services/mp.js
export const MP_BASE_URL =
  process.env.EXPO_PUBLIC_MP_BASE_URL ||
  'https://futbol-mp-backend.onrender.com';

export const MP_USE_PROD =
  String(process.env.EXPO_PUBLIC_MP_USE_PROD || 'false').toLowerCase() === 'true';
