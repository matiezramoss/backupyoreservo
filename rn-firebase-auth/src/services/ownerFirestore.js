// src/services/ownerFirestore.js
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from './firebase';

// Listado simple: por defecto ordena por id (client-side).
export async function ownerListDocs(colPath) {
  const ref = collection(db, colPath);
  // Intento ordenar por createdAt si existe
  let snap;
  try {
    snap = await getDocs(query(ref, orderBy('createdAt', 'desc'), limit(200)));
  } catch {
    snap = await getDocs(ref);
  }
  const rows = [];
  snap.forEach((d) => rows.push({ id: d.id, ...d.data() }));
  // si no hay createdAt, ordeno por id
  if (!rows.length || rows.every((r) => !r.createdAt)) {
    rows.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  }
  return rows;
}

export async function ownerGetDoc(colPath, id) {
  const dref = doc(db, colPath, id);
  const s = await getDoc(dref);
  return s.exists() ? s.data() : null;
}

export async function ownerCreate(colPath, base = {}) {
  const cref = collection(db, colPath);
  const res = await addDoc(cref, { ...base, createdAt: base.createdAt ?? serverTimestamp() });
  return res.id;
}

export async function ownerUpdateFields(colPath, id, patch) {
  const dref = doc(db, colPath, id);
  await updateDoc(dref, patch);
}

export async function ownerReplace(colPath, id, data) {
  const dref = doc(db, colPath, id);
  await setDoc(dref, data, { merge: false });
}

export async function ownerDelete(colPath, id) {
  const dref = doc(db, colPath, id);
  await deleteDoc(dref);
}
