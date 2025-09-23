// // src/services/complejos.js
// import { collection, onSnapshot, query } from 'firebase/firestore';
// import { db } from '../services/firebase';

// /**
//  * Trae documentos de /complejos tal cual, pero:
//  * - deja el GeoPoint crudo en `direccionGeo` (para el mapa)
//  * - intenta exponer un `address` string (si tenés dirección visible)
//  * - normaliza tipos (si existieran)
//  */
// export function subscribeComplejos(cb, onError) {
//   const q = query(collection(db, 'complejos'));

//   return onSnapshot(
//     q,
//     (snap) => {
//       const rows = snap.docs.map((d) => {
//         const data = d.data() || {};

//         // Mantener el GeoPoint crudo (o {_lat,_long}) para el mapa
//         const direccionGeo = data.direccion ?? null;

//         // Dirección de texto visible (si la tenés con otro nombre)
//         let address = '';
//         if (typeof data.address === 'string') address = data.address;
//         else if (typeof data.direccion === 'string') address = data.direccion; // por si guardaste texto en el mismo campo
//         else if (typeof data.direccionLabel === 'string') address = data.direccionLabel;

//         // Tipos (opcional)
//         let tipos = [];
//         if (Array.isArray(data.tipos)) {
//           tipos = data.tipos;
//         } else if (data.canchas && typeof data.canchas === 'object') {
//           tipos = Object.keys(data.canchas)
//             .map((k) => parseInt(k, 10))
//             .filter((n) => !Number.isNaN(n))
//             .sort((a, b) => a - b);
//         }

//         return {
//           id: d.id,
//           name: typeof data.name === 'string' ? data.name : '',
//           address,                 // texto para UI
//           direccionGeo,            // GeoPoint/obj para mapa
//           phone: typeof data.phone === 'string' ? data.phone : '',
//           photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
//           tipos,
//           // podés agregar otros campos si necesitás
//         };
//       });

//       // DEBUG: ver cuántos docs trae y ejemplos de direccionGeo
//       console.log('[SERV] complejos:', rows.length);
//       if (rows[0]) console.log('[SERV] ejemplo direccionGeo:', rows[0].direccionGeo);

//       cb(rows);
//     },
//     (e) => onError?.(e)
//   );
// }

// src/services/complejos.js
import { collection, onSnapshot, query } from 'firebase/firestore';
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

          // ⚡ si no está activo, lo descartamos más abajo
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
            isActive,                // lo guardamos para control
            name: typeof data.name === 'string' ? data.name : '',
            address,
            direccionGeo,
            phone: typeof data.phone === 'string' ? data.phone : '',
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            tipos,
          };
        })
        // 🚀 filtra solo activos
        .filter((row) => row.isActive);

      console.log('[SERV] complejos activos:', rows.length);
      cb(rows);
    },
    (e) => onError?.(e)
  );
}
