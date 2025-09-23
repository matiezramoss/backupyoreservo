// src/services/reservas.js
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

/**
 * key = "YYYY-MM-DD|tipo|HH:MM" (evita índices compuestos)
 */
function buildKey({ fecha, tipo, hora }) {
  return `${fecha}|${tipo}|${hora}`;
}

/**
 * Cuenta reservas existentes para un complejo y un slot exacto.
 * Retorna un número (0,1,2,...).
 */
export async function contarReservas({ complejoId, fecha, tipo, hora }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const q = query(col, where('key', '==', key));
  const snap = await getDocs(q);
  return snap.size;
}

/**
 * Crea una reserva (puede usarse más adelante).
 * Valida antes afuera que haya disponibilidad.
 */
export async function crearReserva({ complejoId, fecha, tipo, hora, userId, meta = {} }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  return addDoc(col, {
    key,
    fecha,      // "YYYY-MM-DD"
    tipo,       // 5|6|7|11
    hora,       // "HH:MM"
    userId: userId || null,
    createdAt: serverTimestamp(),
    estado: 'confirmada',
    ...meta,
  });
}
