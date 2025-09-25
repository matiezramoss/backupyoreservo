// src/services/storage.js
import { getApp } from 'firebase/app';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const storage = getStorage(getApp());

export async function uploadImageFromUri(uri, dstPath) {
  if (!uri) throw new Error('URI vacía');
  const res = await fetch(uri);
  const blob = await res.blob();
  const r = ref(storage, dstPath);
  await uploadBytes(r, blob);
  return await getDownloadURL(r);
}
