// src/services/reservas.js
import {
  collection, addDoc, getCountFromServer, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from '../services/firebase';

// key = "YYYY-MM-DD|tipo|HH:MM"
const buildKey = ({ fecha, tipo, hora }) => `${fecha}|${tipo}|${hora}`;

export async function contarReservas({ complejoId, fecha, tipo, hora }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const q = query(col, where('key', '==', key));
  const snap = await getCountFromServer(q);
  return snap.data().count;
}

export async function hayDisponibilidad({ complejoId, fecha, tipo, hora, totalTipo }) {
  const count = await contarReservas({ complejoId, fecha, tipo, hora });
  return count < Number(totalTipo || 0);
}

/** Usuario NORMAL crea PENDING para sí mismo (cumple tus rules) */
export async function crearPreReservaUsuario({ complejoId, fecha, tipo, hora, meta = {} }) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('No hay sesión activa');
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const ref = await addDoc(col, {
    key, fecha, tipo, hora,
    userId: uid,
    estado: 'pending',
    createdAt: serverTimestamp(),
    ...meta,
  });
  return ref.id;
}

/** OWNER/ADMIN: puede crear pending o confirmada, debe incluir createdBy y channel */
export async function adminCrearReserva({ complejoId, fecha, tipo, hora, userId, estado = 'pending', channel = 'admin', createdBy, meta = {} }) {
  if (!createdBy) throw new Error('Falta createdBy (uid del admin/owner)');
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const ref = await addDoc(col, {
    key, fecha, tipo, hora,
    userId,
    estado,               // 'pending' | 'confirmada'
    channel,              // 'admin' | 'online' | 'webhook'
    createdBy,            // auth.currentUser.uid del owner/admin
    createdAt: serverTimestamp(),
    ...meta,
  });
  return ref.id;
}
