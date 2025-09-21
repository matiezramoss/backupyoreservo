import { auth, db } from '../firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';

// Mapea códigos de Firebase a mensajes legibles
export function getAuthErrorMessage(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ese email ya está registrado. Iniciá sesión o recuperá tu contraseña.';
    case 'auth/invalid-email':
      return 'El email no es válido.';
    case 'auth/weak-password':
      return 'La contraseña es muy débil (mínimo 6 caracteres).';
    case 'auth/user-not-found':
      return 'No existe un usuario con ese email.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Credenciales inválidas (email o contraseña).';
    default:
      return error?.message ?? 'Ocurrió un error inesperado.';
  }
}

// ⬇️ si querés “sembrar” un admin por email durante dev (no es seguro para prod):
const DEV_ADMIN_EMAILS = new Set([
  // 'tu-admin@tu-dominio.com',
]);

export async function signUp({ email, password, displayName }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);

  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }

  // Rol por defecto: usuario (isAdmin: false)
  const isAdmin = DEV_ADMIN_EMAILS.has((cred.user.email || '').toLowerCase());

  await setDoc(
    doc(db, 'users', cred.user.uid),
    {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: displayName || '',
      isAdmin,                           // 👈 guardamos rol
      role: isAdmin ? 'admin' : 'user',  // opcional, por legibilidad
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );

  return cred.user;
}

export async function signIn({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOut() {
  return fbSignOut(auth);
}

export async function getUserDoc(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
  return true;
}
