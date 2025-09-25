// src/services/ownerFirestore.js
import { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getApp } from 'firebase/app';

const db = getFirestore(getApp());

function pathToDoc(path, id) {
  // path puede ser 'complejos', 'news', 'complejos/ABC/reservas'
  const segs = String(path || '').split('/').filter(Boolean);
  if (!segs.length) throw new Error('Path inválido');
  if (id) segs.push(String(id));
  return doc(db, ...segs);
}

export async function ownerRead(path, id) {
  const ref = pathToDoc(path, id);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function ownerSet(path, id, data, merge = true) {
  const ref = pathToDoc(path, id || undefined);
  const payload = typeof data === 'object' && data !== null ? data : {};
  // helper: si el doc no tiene createdAt/updatedAt, ayuda
  const nowFields = { updatedAt: serverTimestamp() };
  if (!payload.createdAt) nowFields.createdAt = serverTimestamp();
  await setDoc(ref, { ...payload, ...nowFields }, { merge });
  return ref.id;
}

export async function ownerReplace(path, id, data) {
  const ref = pathToDoc(path, id || undefined);
  const payload = typeof data === 'object' && data !== null ? data : {};
  await setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: false });
  return ref.id;
}

export async function ownerDelete(path, id) {
  const ref = pathToDoc(path, id);
  await deleteDoc(ref);
}
