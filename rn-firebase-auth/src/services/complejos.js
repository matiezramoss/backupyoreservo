// src/services/complejos.js
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';

export function subscribeComplejos(cb, onError) {
  const ref = collection(db, 'complejos');
  // si querés orden por nombre:
  const q = query(ref, orderBy('name', 'asc'));

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          id: d.id,
          name: data.name ?? '',
          // normaliza address; si solo existe 'direccion', lo usa
          address: data.address ?? data.direccion ?? '',
          phone: data.phone ?? '',
          tipos: Array.isArray(data.tipos) ? data.tipos : [],
          photoUrl: data.photoUrl ?? '',
          // guardamos coords crudas por si después las usamos en el mapa
          coords: data.coords ?? data.coordenadas ?? null,
        };
      });
      cb(rows);
    },
    (e) => onError?.(e)
  );
}
