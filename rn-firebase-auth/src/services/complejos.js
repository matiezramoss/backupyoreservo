// src/services/complejos.js
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from './firebase';

function formatGeoMaybe(v) {
  if (!v || typeof v !== 'object') return '';
  const lat = v.latitude ?? v._lat;
  const lng = v.longitude ?? v._long;
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
  return '';
}

export function subscribeComplejos(onRows, onError) {
  const q = query(collection(db, 'complejos'), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data() || {};

        // Tipos: preferimos array 'tipos'; si no, lo derivamos del map 'canchas'
        let tipos = Array.isArray(data.tipos)
          ? data.tipos
          : Object.keys(data.canchas || {})
              .map((k) => parseInt(k, 10))
              .filter((n) => !Number.isNaN(n));

        if (Array.isArray(tipos)) {
          tipos = [...tipos].sort((a, b) => a - b);
        } else {
          tipos = [];
        }

        // Dirección: forzar SIEMPRE string (si es GeoPoint lo formateamos)
        let direccion = data.direccion ?? data.address ?? '';
        if (typeof direccion === 'object') {
          direccion = formatGeoMaybe(direccion);
        }
        if (typeof direccion !== 'string') direccion = '';

        return {
          id: d.id,
          name: typeof data.name === 'string' ? data.name : '',
          direccion,
          phone: typeof data.phone === 'string' ? data.phone : '',
          photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
          tipos,
          // NUNCA exponemos el GeoPoint crudo al UI
        };
      });

      onRows(rows);
    },
    (err) => onError?.(err)
  );
}
