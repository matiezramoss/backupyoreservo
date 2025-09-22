// src/services/complexes.js
import { collection, onSnapshot, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Suscripción en tiempo real a /complejos
 * @param {(docs: any[]) => void} onData
 * @returns {() => void} unsubscribe
 */
export function subscribeComplejos(onData) {
  const q = query(collection(db, 'complejos'), orderBy('name', 'asc'));
  const unsub = onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    onData(items);
  });
  return unsub;
}

/**
 * Fetch one-shot (no suscripción)
 */
export async function fetchComplejosOnce() {
  const q = query(collection(db, 'complejos'), orderBy('name', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
