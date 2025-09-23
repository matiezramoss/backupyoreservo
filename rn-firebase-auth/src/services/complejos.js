// src/services/complejos.js
import { collection, getDocs, onSnapshot, query } from 'firebase/firestore';
import { db } from '../services/firebase';

/**
 * Suscripción a /complejos:
 * - Filtra solo los que tienen isActive === true
 * - Mantiene GeoPoint crudo en `direccionGeo`
 * - Normaliza address, phone, photoUrl y tipos
 */
export function subscribeComplejos(cb, onError) {
  const q = query(collection(db, 'complejos'));

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => {
          const data = d.data() || {};

          const isActive = data.isActive === true;

          const direccionGeo = data.direccion ?? null;

          let address = '';
          if (typeof data.address === 'string') address = data.address;
          else if (typeof data.direccion === 'string') address = data.direccion;
          else if (typeof data.direccionLabel === 'string') address = data.direccionLabel;

          let tipos = [];
          if (Array.isArray(data.tipos)) {
            tipos = data.tipos;
          } else if (data.canchas && typeof data.canchas === 'object') {
            tipos = Object.keys(data.canchas)
              .map((k) => parseInt(k, 10))
              .filter((n) => !Number.isNaN(n))
              .sort((a, b) => a - b);
          }

          return {
            id: d.id,
            isActive,
            name: typeof data.name === 'string' ? data.name : '',
            address,
            direccionGeo,
            phone: typeof data.phone === 'string' ? data.phone : '',
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            tipos,
            canchas:
              data.canchas && typeof data.canchas === 'object'
                ? data.canchas
                : {}, // {5:4, 7:2, ...}
          };
        })
        .filter((row) => row.isActive);

      console.log('[SERV] complejos activos (sub):', rows.length);
      cb(rows);
    },
    (e) => onError?.(e)
  );
}

/**
 * One-shot: obtiene todos los complejos activos
 * Útil para búsquedas (ej: Disponibilidad).
 */
export async function fetchComplejosActivos() {
  const q = query(collection(db, 'complejos'));
  const snap = await getDocs(q);

  const rows = snap.docs
    .map((d) => {
      const data = d.data() || {};
      const isActive = data.isActive === true;

      const direccionGeo = data.direccion ?? null;

      let address = '';
      if (typeof data.address === 'string') address = data.address;
      else if (typeof data.direccion === 'string') address = data.direccion;
      else if (typeof data.direccionLabel === 'string') address = data.direccionLabel;

      let tipos = [];
      if (Array.isArray(data.tipos)) {
        tipos = data.tipos;
      } else if (data.canchas && typeof data.canchas === 'object') {
        tipos = Object.keys(data.canchas)
          .map((k) => parseInt(k, 10))
          .filter((n) => !Number.isNaN(n))
          .sort((a, b) => a - b);
      }

      return {
        id: d.id,
        isActive,
        name: typeof data.name === 'string' ? data.name : '',
        address,
        direccionGeo,
        phone: typeof data.phone === 'string' ? data.phone : '',
        photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
        tipos,
        canchas:
          data.canchas && typeof data.canchas === 'object'
            ? data.canchas
            : {},
      };
    })
    .filter((row) => row.isActive);

  console.log('[SERV] complejos activos (fetch):', rows.length);
  return rows;
}
