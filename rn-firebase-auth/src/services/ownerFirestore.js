// src/services/ownerFirestore.js
<<<<<<< HEAD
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
=======
import { getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
} from 'firebase/firestore';

const db = getFirestore(getApp());

function splitPath(path = '') {
  const segs = String(path).split('/').filter(Boolean);
  if (!segs.length) throw new Error('Path inválido');
  return segs;
}

function docRefFrom(path, id) {
  const segs = splitPath(path);
  if (id) return doc(db, ...segs, String(id));
  if (segs.length % 2 === 0) throw new Error('El path apunta a documento. Para auto-ID, pasá una colección.');
  const colRef = collection(db, ...segs);
  return doc(colRef); // auto-id
}

export async function ownerRead(path, id) {
  if (!id) throw new Error('ownerRead requiere path + docId');
  const ref = docRefFrom(path, id);
>>>>>>> ec0380a (creo que isowner implementado ok)
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function ownerSet(path, id, data, merge = true) {
<<<<<<< HEAD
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
=======
  const ref = docRefFrom(path, id || undefined);
  const base = typeof data === 'object' && data !== null ? data : {};
  const times = { updatedAt: serverTimestamp() };
  if (!base.createdAt) times.createdAt = serverTimestamp();
  await setDoc(ref, { ...base, ...times }, { merge });
  return ref.id;
}

export async function ownerList(path, pageSize = 20, cursor = null) {
  const segs = splitPath(path);
  if (segs.length % 2 === 0) throw new Error('Para listar necesitás una colección (path con segmentos impares).');
  const colRef = collection(db, ...segs);
  let q = query(colRef, orderBy('createdAt', 'desc'), limit(pageSize));
  if (cursor) q = query(colRef, orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize));
  const snap = await getDocs(q);
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data(), _snap: d }));
  const nextCursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : null;
  return { rows, nextCursor };
}

export async function ownerUpdateFields(path, id, partialData) {
  return ownerSet(path, id, partialData, true);
>>>>>>> ec0380a (creo que isowner implementado ok)
}
