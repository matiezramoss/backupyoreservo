// src/services/adminApi.js
import { auth } from '../services/firebase';

const BASE =
  (global?.__fbConfig?.MP_BASE_URL) ||
  process.env.EXPO_PUBLIC_MP_BASE_URL ||
  'https://futbol-mp-backend.onrender.com';

async function post(path, body) {
  const idToken = await auth.currentUser?.getIdToken?.();
  const res = await fetch(`${String(BASE).replace(/\/$/, '')}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify(body || {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

/** Crea reserva presencial transaccional (sin MP) */
export function crearReservaAdminViaBackend({
  complejoId, fecha, hora, tipo, fullName, email, phone, userId,
}) {
  return post('/admin/create-booking', {
    complejoId, fecha, hora, tipo, fullName, email, phone, userId,
  });
}
