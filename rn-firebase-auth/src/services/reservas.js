// src/services/reservas.js
import {
  collection,
  addDoc,
  getDocs,
  getCountFromServer,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../services/firebase';

/** key = "YYYY-MM-DD|tipo|HH:MM" (evita índices compuestos) */
function buildKey({ fecha, tipo, hora }) {
  return `${fecha}|${tipo}|${hora}`;
}

/** Cuenta reservas existentes para un complejo y un slot exacto. */
export async function contarReservas({ complejoId, fecha, tipo, hora }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const q = query(col, where('key', '==', key));
  // podés usar getDocs o getCountFromServer; dejo count (menos data transferida)
  const snap = await getCountFromServer(q);
  return snap.data().count;
}

/** Verifica si hay cupo (totalTipo es la capacidad p/ese tipo). */
export async function hayDisponibilidad({ complejoId, fecha, tipo, hora, totalTipo }) {
  const count = await contarReservas({ complejoId, fecha, tipo, hora });
  return count < (Number(totalTipo) || 0);
}

/** Crea PRE-reserva (para usar antes del pago). */
export async function crearPreReserva({ complejoId, fecha, tipo, hora, userId, meta = {} }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const ref = await addDoc(col, {
    key,
    fecha,
    tipo,
    hora,
    userId,
    estado: 'pending',            // luego se pasa a 'paid' o 'cancelled'
    createdAt: serverTimestamp(),
    ...meta,
  });
  return ref.id;
}

/** Crea reserva confirmada (si preferís saltar pre-reserva). */
export async function crearReserva({ complejoId, fecha, tipo, hora, userId, meta = {} }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const ref = await addDoc(col, {
    key,
    fecha,
    tipo,
    hora,
    userId,
    estado: 'confirmada',
    createdAt: serverTimestamp(),
    ...meta,
  });
  return ref.id;
}
