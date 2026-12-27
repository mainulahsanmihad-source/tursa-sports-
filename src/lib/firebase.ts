import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

/**
 * Public client Firebase web configuration preserved from the project's
 * attached `firebase-applet-config_8c7ac9c8.json` (project: independent-rainfall-t6t0w).
 * Security is enforced strictly via `firestore.rules` and server-side backend checks.
 */
const firebaseConfig = {
  projectId: 'independent-rainfall-t6t0w',
  appId: '1:988761450756:web:60b0284609e1304b020851',
  apiKey: 'AIzaSyA2phUQLebyl8qF-WVJPmFdvD8a5bepLpg',
  authDomain: 'independent-rainfall-t6t0w.firebaseapp.com',
  storageBucket: 'independent-rainfall-t6t0w.firebasestorage.app',
  messagingSenderId: '988761450756',
  measurementId: '',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const optionalDatabaseId = (
  import.meta.env.VITE_FIREBASE_DATABASE_ID as string | undefined
)?.trim();

try {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = optionalDatabaseId ? getFirestore(app, optionalDatabaseId) : getFirestore(app);
} catch (error) {
  console.warn('Firebase initialization skipped:', error);
}

export { app, auth, db, firebaseConfig };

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
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let cachedConnectionResult: 'connected' | 'offline' | 'unconfigured' | null = null;
let pendingConnectionCheck: Promise<'connected' | 'offline' | 'unconfigured'> | null = null;

export async function testConnection(): Promise<'connected' | 'offline' | 'unconfigured'> {
  if (!db) return 'unconfigured';
  if (cachedConnectionResult) return cachedConnectionResult;
  if (pendingConnectionCheck) return pendingConnectionCheck;

  pendingConnectionCheck = (async () => {
    const databaseId = optionalDatabaseId || '(default)';
    const probeUrl =
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}` +
      `/databases/${encodeURIComponent(databaseId)}/documents/test/connection` +
      `?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      // Lightweight single-shot REST probe avoids starting Firestore SDK WebChannel
      // retry loops and console errors when the (default) database has not been created yet.
      const res = await fetch(probeUrl, { method: 'GET', signal: controller.signal });
      if (res.status === 200 || res.status === 403) {
        // 200 or 403 (permission denied by rules) confirms the Firestore database exists and responded.
        cachedConnectionResult = 'connected';
        return cachedConnectionResult;
      }
      if (res.status === 404) {
        cachedConnectionResult = 'unconfigured';
        return cachedConnectionResult;
      }
      cachedConnectionResult = 'offline';
      return cachedConnectionResult;
    } catch {
      cachedConnectionResult = 'offline';
      return cachedConnectionResult;
    } finally {
      clearTimeout(timer);
      pendingConnectionCheck = null;
    }
  })();

  return pendingConnectionCheck;
}

export async function signInWithGoogleSeller(): Promise<User | null> {
  if (!auth) throw new Error('Firebase Auth is not initialized.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutSeller(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}
