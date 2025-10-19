// src/services/checks.js
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { app } from '../services/firebase';

const db = getFirestore(app);

export function subscribeChecks({ onlyPending = true, onData, onError }) {
  try {
    const ref = collection(db, 'checks');
    const q = onlyPending
      ? query(ref, where('estado', '==', 'pending'), orderBy('createdAt', 'desc'))
      : query(ref, orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData?.(rows);
    }, (e) => onError?.(e));
  } catch (e) {
    onError?.(e);
    return () => {};
  }
}

export async function createCheck(payload) {
  // payload debe incluir los campos mínimos exigidos por las rules
  const ref = collection(db, 'checks');
  const body = {
    ...payload,
    createdAt: serverTimestamp(),
    estado: 'pending',
    channel: 'check',
  };
  const res = await addDoc(ref, body);
  return res.id;
}

export async function updateCheckStatus({ checkId, estado, reviewerUid, reason }) {
  const ref = doc(db, 'checks', checkId);
  await updateDoc(ref, {
    estado,
    reviewedBy: reviewerUid || null,
    reviewedAt: serverTimestamp(),
    reason: reason || null,
  });
}
