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

  // ✅ Activo si NO está explicitamente en false (soporta isActive y/o active)
  const activeFlag = (data.isActive !== false) && (data.active !== false);
  if (withActiveFilter && !activeFlag) return null;

  // ✅ Mantener GeoPoint intacto y disponible con AMBOS nombres
  const direccionGeo = data.direccion ?? null; // GeoPoint
  const direccion = data.direccion ?? null;     // mismo objeto (compat con pantallas que esperan "direccion")

  // Address legible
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

  // ✅ priceByType si existe (no tocar forma)
  const priceByType = (data.priceByType && typeof data.priceByType === 'object')
    ? data.priceByType
    : null;

  return {
    id: d.id,

    // Flags de actividad
    isActive: data.isActive === true,
    active: data.active === true,

    name: typeof data.name === 'string' ? data.name : '',
    address,
    // ✅ Exponemos ambos nombres para compatibilidad
    direccionGeo,   // legado (tu nombre original en este servicio)
    direccion,      // campo crudo tal cual en Firestore (GeoPoint)

    phone: typeof data.phone === 'string' ? data.phone : '',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    tipos,
    canchas,
    horariosBase,

    // Precios
    priceByType,         // mapa por tipo si existe
    price: pickPrice(data),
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
