// src/services/ownerActividad.js
import {
    collectionGroup,
    limit,
    onSnapshot,
    orderBy,
    query,
    where,
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Suscripción para OWNER: todas las reservas confirmadas (seña o total),
 * de todos los complejos, ordenadas por creación descendente.
 *
 * onData(rows) => rows: [{ id, ...data, complejoId, _path }]
 * onError(err)
 *
 * Opciones:
 *  - daysBack (número): no se filtra por fecha en el server (solo UI), queda a 7 días visualmente si querés.
 *  - max (número): límite de documentos (default 500)
 */
export function subscribeOwnerActividad(onData, onError, { max = 500 } = {}) {
  try {
    // collectionGroup a todas las subcolecciones complejos/{id}/reservas
    const cg = collectionGroup(db, 'reservas');

    // Tomamos solamente estado confirmada
    // (No filtramos por campos anidados de pago para mantener compatibilidad)
    const q = query(
      cg,
      where('estado', '==', 'confirmada'),
      orderBy('createdAt', 'desc'),
      limit(max)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => {
          // complejoId = /complejos/{id}/reservas/{doc}
          // parent (reservas) -> parent (complejo)
          const complejoId = d.ref?.parent?.parent?.id || null;
        return {
            id: d.id,
            ...d.data(),
            complejoId,
            _path: d.ref?.path || '', // útil para soporte
          };
        });
        onData?.(rows);
      },
      (e) => onError?.(e)
    );

    return unsub;
  } catch (e) {
    onError?.(e);
    return () => {};
  }
}
