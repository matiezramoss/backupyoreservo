// src/services/complejos.js
import { collection, getDocs, onSnapshot, query } from 'firebase/firestore';
import { db } from '../services/firebase';

// Normaliza distintos nombres posibles en la BDD
function pickPrice(data) {
  if (typeof data.price === 'string') return data.price;
  if (typeof data.precio === 'string') return data.precio;
  if (typeof data.costo === 'string') return data.costo;
  return '';
}

/** Normaliza un doc de /complejos */
function normalizeComplejo(d, withActiveFilter = true) {
  const data = d.data() || {};
  const isActive = data.isActive === true;
  if (withActiveFilter && !isActive) return null;

  const direccionGeo = data.direccion ?? null;

  let address = '';
  if (typeof data.address === 'string') address = data.address;
  else if (typeof data.direccion === 'string') address = data.direccion;
  else if (typeof data.direccionLabel === 'string') address = data.direccionLabel;

  // Tipos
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
    canchas,
    horariosBase,
    price: pickPrice(data), // 👈 vuelve el precio
  };
}

/** Suscripción */
export function subscribeComplejos(cb, onError) {
  const q = query(collection(db, 'complejos'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => normalizeComplejo(d, true)).filter(Boolean);
      cb(rows);
    },
    (e) => onError?.(e)
  );
}

/** One-shot */
export async function fetchComplejosActivos() {
  const q = query(collection(db, 'complejos'));
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => normalizeComplejo(d, true)).filter(Boolean);
  return rows;
}
