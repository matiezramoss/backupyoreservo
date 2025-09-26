// src/services/adminScope.js
import {
  doc, getDoc, onSnapshot, collection, query, where, orderBy,
  addDoc, updateDoc, deleteDoc
} from 'firebase/firestore';
import { db, auth } from '../services/firebase';

/** Devuelve el complexId del admin: users/{uid}.adminOf[0] o complejos con adminUids contiene uid */
export async function findMyAdminComplejoId(uid) {
  const current = uid || auth.currentUser?.uid;
  if (!current) return null;

  // por users
  const usnap = await getDoc(doc(db, 'users', current));
  const udata = usnap.exists() ? usnap.data() : {};
  if (Array.isArray(udata?.adminOf) && udata.adminOf.length > 0) {
    return String(udata.adminOf[0]);
    }

  // fallback por complejos.adminUids
  const col = collection(db, 'complejos');
  const qref = query(col, where('adminUids', 'array-contains', current));
  const sn = await (await import('firebase/firestore')).getDocs(qref);
  if (!sn.empty) return sn.docs[0].id;

  return null;
}

/** Lee una vez el complejo (para capacidad, etc.) */
export async function getComplejoOnce(complexId) {
  const snap = await getDoc(doc(db, 'complejos', complexId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Suscripción al doc del complejo */
export function subscribeComplejoById(complexId, cb, onErr) {
  if (!complexId) return () => {};
  const ref = doc(db, 'complejos', complexId);
  return onSnapshot(ref, (snap) => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null), onErr);
}

/** Subs reservas de un día (ordenado por hora) */
export function subscribeReservasByDate(complexId, dateStr, cb, onErr) {
  if (!complexId || !dateStr) return () => {};
  const base = collection(db, 'complejos', complexId, 'reservas');
  const qref = query(base, where('fecha', '==', dateStr), orderBy('hora', 'asc'));
  return onSnapshot(qref, (qs) => {
    const rows = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    cb(rows);
  }, onErr);
}

/** Subs reservas rango [from..to], orden fecha/hora (requerirá índice compuesto) */
export function subscribeReservasRango(complexId, fromStr, toStr, cb, onErr) {
  if (!complexId || !fromStr || !toStr) return () => {};
  const base = collection(db, 'complejos', complexId, 'reservas');
  const qref = query(
    base,
    where('fecha', '>=', fromStr),
    where('fecha', '<=', toStr),
    orderBy('fecha', 'asc'),
    orderBy('hora', 'asc')
  );
  return onSnapshot(qref, (qs) => {
    const rows = qs.docs.map(d => ({ id: d.id, ...d.data() }));
    cb(rows);
  }, onErr);
}

/** Crea reserva admin (sin MP). Rellena userId con uid admin si no se indica. Cumple tus rules. */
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
    estado,                       // 'confirmada' o 'pending'
    createdAt: new Date().toISOString(), // string ISO OK (reglas aceptan cualquiera)
    createdBy: auth.currentUser?.uid || 'admin',
    channel: 'admin',
    // opcionales que tus rules permiten:
    paymentMethod: 'admin',
    paymentStatus: 'ok',
    canchaId: canchaId ?? null,
    price: price ?? null,
    customerName: name || '',
    customerPhone: phone || '',
    notes: email || ''
  };

  const base = collection(db, 'complejos', complexId, 'reservas');
  await addDoc(base, payload);
}

export async function updateReserva(complexId, reservaId, patch) {
  const ref = doc(db, 'complejos', complexId, 'reservas', reservaId);
  await updateDoc(ref, { ...patch });
}

export async function deleteReserva(complexId, reservaId) {
  const ref = doc(db, 'complejos', complexId, 'reservas', reservaId);
  await deleteDoc(ref);
}

/** Capacidad por tipo (número) leyendo canchas */
export function capacidadTipo(cx, tipo) {
  if (!cx) return 0;
  const v = cx?.canchas?.[String(tipo)] ?? cx?.canchas?.[tipo];
  return typeof v === 'number' ? v : 0;
}
