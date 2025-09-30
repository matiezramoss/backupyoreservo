// src/services/reservas.js
import {
  collection,
  collectionGroup,
  addDoc,
  getCountFromServer,
  query,
  where,
  serverTimestamp,
  onSnapshot,
  orderBy,
  doc,
  updateDoc,
  limit,
  getDocs,
  getDoc,
} from 'firebase/firestore';
import { db, auth } from './firebase';

/** Estados que OCUPAN cupo. Las canceladas no cuentan. */
export const ESTADOS_ACTIVOS = ['pending', 'confirmada'];

/** key = "YYYY-MM-DD|tipo|HH:MM" */
export const buildKey = ({ fecha, tipo, hora }) => `${fecha}|${tipo}|${hora}`;

const pad2 = (n) => String(n).padStart(2, '0');
export const dateToISO = (d) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Helpers internos
const normalizeHora = (h) => {
  const m = String(h).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return h;
  return `${pad2(Number(m[1]))}:${m[2]}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/* -----------------------------------------------------------
 * DISPONIBILIDAD / CUPOS
 * ----------------------------------------------------------*/

/** Conteo one-shot de reservas ACTIVAS por franja */
export async function contarReservas({ complejoId, fecha, tipo, hora }) {
  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const qref = query(
    col,
    where('key', '==', key),
    where('estado', 'in', ESTADOS_ACTIVOS)
  );
  const snap = await getCountFromServer(qref);
  return snap.data().count || 0;
}

/** Listener en vivo por franja usando fecha/tipo/hora */
export function listenCupos({ complejoId, fecha, tipo, hora, onChange }) {
  const key = buildKey({ fecha, tipo, hora });
  return listenCuposByKey({ complejoId, key, onChange });
}

/** Listener en vivo por franja usando la key completa */
export function listenCuposByKey({ complejoId, key, onChange }) {
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const qref = query(
    col,
    where('key', '==', key),
    where('estado', 'in', ESTADOS_ACTIVOS)
  );
  const unsub = onSnapshot(qref, (snap) => onChange(snap.size));
  return { unsubscribe: unsub };
}

/* -----------------------------------------------------------
 * CONTADORES (para Home admin)
 * ----------------------------------------------------------*/

/** Contador EN VIVO: total de reservas ACTIVAS de HOY */
export function listenCountHoy({ complejoId, onChange }) {
  const hoy = dateToISO(new Date());
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const qref = query(
    col,
    where('fecha', '==', hoy),
    where('estado', 'in', ESTADOS_ACTIVOS),
    orderBy('hora', 'asc')
  );
  return onSnapshot(qref, (sn) => onChange(sn.size));
}

/**
 * Contador EN VIVO: próximas reservas ACTIVAS
 * = (resto de HOY con hora > ahora) + (todas las de fechas > HOY)
 */
export function listenCountFuturas({ complejoId, onChange }) {
  const hoy = dateToISO(new Date());
  const hhmm = nowHHMM();
  const col = collection(db, 'complejos', complejoId, 'reservas');

  let hoyArr = [];
  let futArr = [];

  const unsubA = onSnapshot(
    query(
      col,
      where('fecha', '==', hoy),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('hora', 'asc')
    ),
    (sn) => {
      hoyArr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      const restantesHoy = hoyArr.filter((r) => normalizeHora(r.hora) > hhmm);
      onChange(restantesHoy.length + futArr.length);
    }
  );

  const unsubB = onSnapshot(
    query(
      col,
      where('fecha', '>', hoy),
      where('estado', 'in', ESTADOS_ACTIVOS),
      orderBy('fecha', 'asc'),
      orderBy('hora', 'asc')
    ),
    (sn) => {
      futArr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
      const restantesHoy = hoyArr.filter((r) => normalizeHora(r.hora) > hhmm);
      onChange(restantesHoy.length + futArr.length);
    }
  );

  // Devolvemos un "composite unsubscribe"
  return () => {
    try { unsubA(); } catch {}
    try { unsubB(); } catch {}
  };
}

/* -----------------------------------------------------------
 * CREAR RESERVAS
 * ----------------------------------------------------------*/

/** Usuario (online) -> 'pending' */
export async function crearReservaUsuario({
  complejoId,
  fecha,
  tipo,
  hora,
  meta = {},
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Usuario no logueado');

  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');

  const ref = await addDoc(col, {
    key,
    fecha,
    tipo,
    hora,
    userId: uid,
    estado: 'pending',
    channel: 'online',
    createdBy: uid,
    createdAt: serverTimestamp(),
    ...meta,
  });

  return ref.id;
}

/** Admin (presencial) -> SIEMPRE 'confirmada' (ocupa cupo) */
export async function crearReservaAdmin({
  complejoId,
  fecha,
  tipo,
  hora,
  userId,
  meta = {},
}) {
  const createdBy = auth.currentUser?.uid;
  if (!createdBy) throw new Error('Falta sesión');

  const key = buildKey({ fecha, tipo, hora });
  const col = collection(db, 'complejos', complejoId, 'reservas');

  const ref = await addDoc(col, {
    key,
    fecha,
    tipo,
    hora,
    userId: userId || createdBy,
    estado: 'confirmada', // ocupa cupo inmediatamente
    channel: 'admin',
    createdBy,
    createdAt: serverTimestamp(),
    ...meta,
  });

  return ref.id;
}

/* -----------------------------------------------------------
 * LECTURAS (admin)
 * ----------------------------------------------------------*/

export async function ultimasReservas({ complejoId, n = 25 }) {
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const qref = query(col, orderBy('createdAt', 'desc'), limit(n));
  const snap = await getDocs(qref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Para listados diarios (cualquier estado) */
export function listenReservasDelDia({ complejoId, fechaISO, onData }) {
  const col = collection(db, 'complejos', complejoId, 'reservas');
  const qref = query(col, where('fecha', '==', fechaISO), orderBy('hora', 'asc'));
  const unsub = onSnapshot(qref, (sn) => {
    const arr = sn.docs.map((d) => ({ id: d.id, ...d.data() }));
    onData(arr);
  });
  return { unsubscribe: unsub };
}

/* -----------------------------------------------------------
 * LECTURAS (usuario)
 * ----------------------------------------------------------*/

/**
 * Lista EN VIVO todas las reservas del usuario (collectionGroup),
 * adjuntando complejoId y, si existe, complejoName.
 * Orden: fecha/hora ascendente para que sea fácil separarlas en UI.
 */
export function listenMisReservas({ userId, onData, onError }) {
  const cg = collectionGroup(db, 'reservas');
  const qref = query(
    cg,
    where('userId', '==', userId),
    orderBy('fecha', 'asc'),
    orderBy('hora', 'asc')
  );

  const unsub = onSnapshot(qref, async (sn) => {
    const rows = await Promise.all(sn.docs.map(async (d) => {
      const data = d.data();
      // d.ref.path: complejos/{complejoId}/reservas/{reservaId}
      const path = d.ref.path.split('/');
      const complejoId = path[1];
      let complejoName = '';
      try {
        const cs = await getDoc(doc(db, 'complejos', complejoId));
        if (cs.exists()) complejoName = cs.data().name || '';
      } catch {}
      return { id: d.id, ...data, complejoId, complejoName };
    }));
    onData(rows);
  }, onError);

  return unsub;
}

/* -----------------------------------------------------------
 * CANCELACIÓN
 * ----------------------------------------------------------*/

/**
 * Cambia a 'cancelada'. Como ya **no** entra en ESTADOS_ACTIVOS,
 * deja de contarse en consultas de disponibilidad/cupo y la UI
 * que filtra por activos desaparece automáticamente.
 */
export async function cancelarReserva({ complejoId, reservaId }) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('No hay sesión');

  const ref = doc(db, 'complejos', complejoId, 'reservas', reservaId);
  await updateDoc(ref, {
    estado: 'cancelada',
    cancelledAt: serverTimestamp(),
    cancelledBy: uid,
  });
}
