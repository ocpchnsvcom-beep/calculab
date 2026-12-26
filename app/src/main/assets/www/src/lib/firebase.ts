import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

type AndroidWindow = Window & {
  AndroidAuth?: { signIn: (webClientId: string) => void };
  __onGoogleToken?: (idToken: string, error: string) => void;
};

export async function signInWithGoogle() {
  const w = window as AndroidWindow;
  // Trong APK: Google chặn đăng nhập popup trong WebView nên dùng đăng nhập của Android
  if (!w.AndroidAuth) return signInWithPopup(auth, googleProvider);
  const idToken = await new Promise<string>((resolve, reject) => {
    w.__onGoogleToken = (token, error) => (token ? resolve(token) : reject(new Error(error)));
    w.AndroidAuth!.signIn(firebaseConfig.oAuthClientId);
  });
  return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

// Startup connectivity verification
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

// Blueprint-synchronized validation helpers (matches firebase-blueprint.json verbatim)
export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  const raw = `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
  return raw.slice(0, 64);
}

export function clampString(value: string, maxLength: number, fallback = ''): string {
  const trimmed = (value ?? '').toString().trim();
  const safe = trimmed.length === 0 ? fallback : trimmed;
  return safe.slice(0, maxLength);
}
