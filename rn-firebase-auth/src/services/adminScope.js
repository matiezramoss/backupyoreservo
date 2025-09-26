// src/services/adminScope.js
import {
  doc, getDoc, onSnapshot, collection,
  query, where, orderBy, addDoc, deleteDoc
} from 'firebase/firestore';
import { db, auth } from '../../src/services/firebase';

/** Devuelve el complejo asignado al admin (primer id en users.adminOf[]) */
export async function findMyAdminComplejoId(uid) {
  const current = uid || auth.currentUser?.uid;
  if (!current) return null;
  const snap = await getDoc(doc(db, 'users', current));
  const data = snap.exists() ? snap.data() : null;
  const arr = Array.isArray(data?.adminOf) ? data.adminOf : [];
  return arr.length ? String(arr[0]) : null;
}

/** Suscripción a un complejo por id (solo lectura) */
export function subscribeComplejoById(complexId, cb, onErr) {
  const ref = doc(db, 'complejos', complexId);
  return onSnapshot(ref, (snap) => {
    cb(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  }, (e) => onErr?.(e));
}

/** Suscripción a reservas de un día (YYYY-MM-DD) ordenadas por hora */
export function subscribeReservasByDate(complexId, dateStr, cb, onErr) {
  const col = collection(db, 'complejos', complexId, 'reservas');
  const q = query(col, where('fecha', '==', dateStr), orderBy('hora', 'asc'));
  return onSnapshot(q, (qs) => {
    const rows = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    cb(rows);
  }, (e) => onErr?.(e));
}

/** Suscripción en rango de fechas [from, to] (YYYY-MM-DD inclusive) */
export function subscribeReservasRango(complexId, fromStr, toStr, cb, onErr) {
  const col = collection(db, 'complejos', complexId, 'reservas');
  const q = query(
    col,
    where('fecha', '>=', fromStr),
    where('fecha', '<=', toStr),
    orderBy('fecha', 'asc'),
    orderBy('hora', 'asc')
  );
  return onSnapshot(q, (qs) => {
    const rows = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    cb(rows);
  }, (e) => onErr?.(e));
}

/** Crea una reserva “admin” (sin MP). Rellena userId con el UID del admin si no se indica */
export async function createReservaAdmin({
  complexId, fecha, hora, tipo,
  email = '', name = '', phone = '',
  estado = 'confirmada', canchaId = null, price = null, userId
}) {
  if (!complexId || !fecha || !hora || !tipo) {
    throw new Error('Faltan campos requeridos para crear la reserva (admin).');
  }

  const uid = userId || auth.currentUser?.uid || 'admin';
  const payload = {
    key: `${fecha}|${tipo}|${hora}`,
    fecha,
    hora,
    tipo: Number(tipo),
    userId: String(uid),
    estado: estado,                   // 'confirmada' o 'pending'
    createdAt: new Date().toISOString(),
    createdBy: auth.currentUser?.uid || 'admin',
    channel: 'admin',
    // opcionales permitidos por tus rules:
    paymentMethod: 'admin',
    paymentStatus: 'ok',
    canchaId: canchaId ?? null,
    price: price ?? null,
    customerName: name || '',
    customerPhone: phone || '',
    notes: email || ''
  };

  const col = collection(db, 'complejos', complexId, 'reservas');
  await addDoc(col, payload);
}

/** Borra una reserva por id dentro del complejo */
export async function deleteReserva(complexId, reservaId) {
  const ref = doc(db, 'complejos', complexId, 'reservas', reservaId);
  await deleteDoc(ref);
}
