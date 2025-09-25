// // src/services/ownerFirestore.js
// import { getApp } from 'firebase/app';
// import {
//   getFirestore,
//   doc,
//   getDoc,
//   setDoc,
//   collection,
//   getDocs,
//   query,
//   orderBy,
//   limit,
//   startAfter,
//   serverTimestamp,
// } from 'firebase/firestore';

// const db = getFirestore(getApp());

// function splitPath(path = '') {
//   const segs = String(path).split('/').filter(Boolean);
//   if (!segs.length) throw new Error('Path inválido');
//   return segs;
// }

// function docRefFrom(path, id) {
//   const segs = splitPath(path);
//   if (id) return doc(db, ...segs, String(id));
//   if (segs.length % 2 === 0) throw new Error('El path apunta a documento. Para auto-ID, pasá una colección.');
//   const colRef = collection(db, ...segs);
//   return doc(colRef); // auto-id
// }

// export async function ownerRead(path, id) {
//   if (!id) throw new Error('ownerRead requiere path + docId');
//   const ref = docRefFrom(path, id);
//   const snap = await getDoc(ref);
//   return snap.exists() ? { id: snap.id, ...snap.data() } : null;
// }

// export async function ownerSet(path, id, data, merge = true) {
//   const ref = docRefFrom(path, id || undefined);
//   const base = typeof data === 'object' && data !== null ? data : {};
//   const times = { updatedAt: serverTimestamp() };
//   if (!base.createdAt) times.createdAt = serverTimestamp();
//   await setDoc(ref, { ...base, ...times }, { merge });
//   return ref.id;
// }

// export async function ownerList(path, pageSize = 20, cursor = null) {
//   const segs = splitPath(path);
//   if (segs.length % 2 === 0) throw new Error('Para listar necesitás una colección (path con segmentos impares).');
//   const colRef = collection(db, ...segs);
//   let q = query(colRef, orderBy('createdAt', 'desc'), limit(pageSize));
//   if (cursor) q = query(colRef, orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize));
//   const snap = await getDocs(q);
//   const rows = snap.docs.map(d => ({ id: d.id, ...d.data(), _snap: d }));
//   const nextCursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : null;
//   return { rows, nextCursor };
// }

// export async function ownerUpdateFields(path, id, partialData) {
//   return ownerSet(path, id, partialData, true);
// }


// src/services/ownerFirestore.js
import {
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  collection,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// Helpers CRUD genéricos para OwnerPanel

export async function ownerRead(colPath, docId) {
  if (!colPath) throw new Error('Falta collection path');
  if (docId) {
    const ref = doc(db, colPath, docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  }
  const ref = collection(db, colPath);
  const snaps = await getDocs(ref);
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function ownerSet(colPath, docId, data) {
  if (!colPath) throw new Error('Falta collection path');
  const payload = { ...data, updatedAt: serverTimestamp() };
  if (docId) {
    const ref = doc(db, colPath, docId);
    await setDoc(ref, payload, { merge: true });
    return docId;
  }
  const ref = collection(db, colPath);
  const r = await addDoc(ref, { ...payload, createdAt: serverTimestamp() });
  return r.id;
}

export async function ownerReplace(colPath, docId, data) {
  if (!colPath || !docId) throw new Error('Falta collection/docId');
  const ref = doc(db, colPath, docId);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() });
  return docId;
}

export async function ownerUpdateFields(colPath, docId, partial) {
  if (!colPath || !docId) throw new Error('Falta collection/docId');
  const ref = doc(db, colPath, docId);
  await updateDoc(ref, { ...partial, updatedAt: serverTimestamp() });
  return docId;
}

export async function ownerDelete(colPath, docId) {
  if (!colPath || !docId) throw new Error('Falta collection/docId');
  const ref = doc(db, colPath, docId);
  await deleteDoc(ref);
  return true;
}

// Helpers de parseo usados en el tab "Complejo"
export function parseTiposCSV(s) {
  if (!s) return [];
  return String(s)
    .split(',')
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => [5, 6, 7, 11].includes(n));
}

export function parseCanchasMap(s) {
  // formato: "5:1,7:2"
  const out = {};
  if (!s) return out;
  String(s)
    .split(',')
    .map((pair) => pair.trim())
    .filter(Boolean)
    .forEach((pair) => {
      const [k, v] = pair.split(':');
      const key = parseInt(String(k).trim(), 10);
      const val = parseInt(String(v).trim(), 10);
      if ([5, 6, 7, 11].includes(key) && Number.isFinite(val)) out[key] = val;
    });
  return out;
}

export function parseHorariosMap(s) {
  // formato: "5:20:00|21:00,7:19:00|20:00"
  const out = {};
  if (!s) return out;
  String(s)
    .split(',')
    .map((seg) => seg.trim())
    .filter(Boolean)
    .forEach((seg) => {
      const [k, rest] = seg.split(':');
      const tipo = parseInt(String(k).trim(), 10);
      if (![5, 6, 7, 11].includes(tipo) || !rest) return;
      // rest puede incluir más ":" por el HH:MM, así que tomamos todo lo que sigue y volvemos a unir
      const hoursPart = seg.slice(seg.indexOf(':') + 1);
      const arr = hoursPart
        .split('|')
        .map((h) => h.trim())
        .filter((h) => /^\d{1,2}:\d{2}$/.test(h));
      if (arr.length) out[tipo] = arr;
    });
  return out;
}
