// src/services/complejos.js
import { collection, getDocs, onSnapshot, query } from 'firebase/firestore';
import { db } from '../services/firebase';

/**
 * Normaliza un doc de /complejos
 */
function normalizeComplejo(d, withActiveFilter = true) {
  const data = d.data() || {};
  const isActive = data.isActive === true;

  if (withActiveFilter && !isActive) return null;

  const direccionGeo = data.direccion ?? null;

  let address = '';
  if (typeof data.address === 'string') address = data.address;
  else if (typeof data.direccion === 'string') address = data.direccion;
  else if (typeof data.direccionLabel === 'string') address = data.direccionLabel;

  // Tipos y mapa de canchas
  let tipos = [];
  if (Array.isArray(data.tipos)) {
    tipos = data.tipos;
  } else if (data.canchas && typeof data.canchas === 'object') {
    tipos = Object.keys(data.canchas)
      .map((k) => parseInt(k, 10))
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b);
  }

  const canchas = data.canchas && typeof data.canchas === 'object' ? data.canchas : {};

  // Horarios base por tipo (string[] "HH:MM")
  const horariosBase =
    data.horariosBase && typeof data.horariosBase === 'object' ? data.horariosBase : {};

  return {
    id: d.id,
    isActive,
    name: typeof data.name === 'string' ? data.name : '',
    address,
    direccionGeo,
    phone: typeof data.phone === 'string' ? data.phone : '',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    tipos,
    canchas,       // {5:4, 7:2, ...}
    horariosBase,  // { "5": ["08:00","09:00",...], "7": [...] }
  };
}

/**
 * Suscripción a /complejos (solo activos)
 */
export function subscribeComplejos(cb, onError) {
  const q = query(collection(db, 'complejos'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => normalizeComplejo(d, true))
        .filter(Boolean);
      console.log('[SERV] complejos activos (sub):', rows.length);
      cb(rows);
    },
    (e) => onError?.(e)
  );
}

/**
 * One-shot: obtiene todos los complejos activos (para búsquedas)
 */
export async function fetchComplejosActivos() {
  const q = query(collection(db, 'complejos'));
  const snap = await getDocs(q);
  const rows = snap.docs
    .map((d) => normalizeComplejo(d, true))
    .filter(Boolean);
  console.log('[SERV] complejos activos (fetch):', rows.length);
  return rows;
}
