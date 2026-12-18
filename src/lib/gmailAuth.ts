import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const GMAIL_READONLY_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

// Token OAuth mantenido únicamente en memoria (nunca en localStorage/sessionStorage)
let inMemoryGmailToken: string | null = null;

export function getGmailAccessToken(): string | null {
  return inMemoryGmailToken;
}

export function clearGmailAccessToken(): void {
  inMemoryGmailToken = null;
}

export function subscribeGmailAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      inMemoryGmailToken = null;
    }
    callback(user);
  });
}

export async function signInAdminGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function getFirebaseIdToken(): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  try {
    return await currentUser.getIdToken();
  } catch {
    return null;
  }
}

export async function signInWithGoogleGmail(): Promise<{
  user: User;
  accessToken: string;
}> {
  const provider = new GoogleAuthProvider();
  provider.addScope(GMAIL_READONLY_SCOPE);
  provider.setCustomParameters({
    prompt: 'consent select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;

  if (!accessToken) {
    throw new Error(
      'No se recibió el permiso de lectura de Gmail. Volvé a intentarlo aceptando el acceso.'
    );
  }

  inMemoryGmailToken = accessToken;
  return { user: result.user, accessToken };
}

export async function signOutGmail(): Promise<void> {
  inMemoryGmailToken = null;
  await signOut(auth);
}
