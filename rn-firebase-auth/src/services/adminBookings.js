// src/services/adminBookings.js
// Servicio exclusivo para isAdmin (presencial).
// No toca tus servicios existentes.

import {
  collection,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  doc,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { db, auth } from '../services/firebase';

/** Estados que ocupan cupo (las canceladas NO se cuentan) */
export const ESTADOS_ACTIVOS = ['pending', 'confirmada'];

/** key: "YYYY-MM-DD|tipo|HH:MM" */
export const buildKey = ({ fecha, tipo, hora }) => `${fecha}|${tipo}|${hora}`;

const pad2 = (n) => String(n).padStart(2, '0');
export const dateToISO = (d) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** ------------------------------------------------------------------
 * Resolver complexId del admin (según tu definición)
 * - users/{uid}.isAdmin === true
 * - users/{uid}.adminOf[0] = id del complejo
 * ------------------------------------------------------------------*/
export async function resolveAdminComplexId() {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const usnap = await getDoc(doc(db, 'users', uid));
  if (!usnap.exists()) return null;
  const u = usnap.data() || {};
  if (u.isAdmin !== true) return null;
  if (Array.isArray(u.adminOf) && u.adminOf.length > 0) {
    return String(u.adminOf[0]);
  }
  return null;
}

/** ------------------------------------------------------------------
 * Crear reserva presencial (isAdmin) -> confirmada
 * Impacta disponibilidad al instante (estado activo).
 * ------------------------------------------------------------------*/
export async function crearReservaPresencial({
  complejoId, // si no lo pasás, lo resolvemos del user admin
  fecha,      // "YYYY-MM-DD"
  tipo,       // 5 | 6 | 7 | 11 (number)
  hora,       // "HH:MM" (dejamos tal cual usás)
  userId,     // opcional: si se registra a nombre de un usuario concreto
  meta = {},  // nombre/teléfono/notas, etc.
}) {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) throw new Error('Sesión requerida');

  const resolvedComplex = complejoId || (await resolveAdminComplexId());
  if (!resolvedComplex) throw new Error('No se pudo resolver el complejo del admin');

  const key = buildKey({ fecha, tipo, hora });
  const ref = await addDoc(collection(db, 'complejos', resolvedComplex, 'reservas'), {
    key,
    fecha,
    tipo,
    hora,
    userId: userId || adminUid, // si no hay user, queda a nombre del admin
    estado: 'confirmada',       // SIEMPRE confirmada, como pediste
    channel: 'admin',           // presencial
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    ...meta,
  });

  return { id: ref.id, complejoId: resolvedComplex };
}

/** ------------------------------------------------------------------
 * Cancelar reserva (libera cupo automáticamente)
 * ------------------------------------------------------------------*/
export async function cancelarReservaAdmin({
  complejoId, // si no lo pasás, lo resolvemos
  reservaId,
}) {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) throw new Error('Sesión requerida');

  const resolvedComplex = complejoId || (await resolveAdminComplexId());
  if (!resolvedComplex) throw new Error('No se pudo resolver el complejo del admin');

  const ref = doc(db, 'complejos', resolvedComplex, 'reservas', reservaId);
  await updateDoc(ref, {
    estado: 'cancelada',
    cancelledAt: serverTimestamp(),
    cancelledBy: adminUid,
  });
}

/** ------------------------------------------------------------------
 * Listeners en tiempo real
 * - HOY: todas las reservas del día actual (cualquier estado)
 * - FUTURAS: desde mañana en adelante (cualquier estado)
 *  *Tu UI puede mostrar el estado en la badge como ya hace ahora*
 * ------------------------------------------------------------------*/
export function listenReservasHoy({ complejoId, onChange }) {
  const resolved = complejoId;
  if (!resolved) throw new Error('Falta complexId');

  const hoy = dateToISO(new Date());
  const qref = query(
    collection(db, 'complejos', resolved, 'reservas'),
    where('fecha', '==', hoy),
    orderBy('hora', 'asc')
  );
  return onSnapshot(qref, (sn) => {
    const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
    onChange(arr);
  });
}

export function listenReservasSiguientes({ complejoId, onChange }) {
  const resolved = complejoId;
  if (!resolved) throw new Error('Falta complexId');

  const d = new Date();
  const mañana = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const mañanaISO = dateToISO(mañana);

  const qref = query(
    collection(db, 'complejos', resolved, 'reservas'),
    where('fecha', '>=', mañanaISO),
    orderBy('fecha', 'asc'),
    orderBy('hora', 'asc')
  );
  return onSnapshot(qref, (sn) => {
    const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
    onChange(arr);
  });
}
