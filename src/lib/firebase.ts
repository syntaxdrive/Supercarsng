import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, GoogleAuthProvider, getAuth } from 'firebase/auth';
import { Firestore, doc, getDocFromServer, getFirestore } from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

declare const __SC_FIREBASE_ENV__: Partial<FirebaseAppletConfig> | undefined;

const clean = (val?: string) => (val || '').trim().replace(/^["']|["']$/g, '');

const localConfigs = import.meta.glob(
  ['/firebase-applet-config.json', '../../firebase-applet-config.json'],
  { eager: true }
) as Record<string, { default: FirebaseAppletConfig } | FirebaseAppletConfig>;

const rawLocalConfig = Object.values(localConfigs)[0];
const localConfig = (rawLocalConfig && 'default' in rawLocalConfig
  ? rawLocalConfig.default
  : rawLocalConfig) as FirebaseAppletConfig | undefined;
const injectedEnv = typeof __SC_FIREBASE_ENV__ !== 'undefined' ? __SC_FIREBASE_ENV__ : undefined;

const normalizeDatabaseId = (val?: string) => {
  const cleaned = clean(val);
  if (!cleaned || cleaned.toLowerCase() === 'default' || cleaned === '(default)') {
    return '(default)';
  }
  return cleaned;
};

const envProjectId = clean(import.meta.env.VITE_FIREBASE_PROJECT_ID || injectedEnv?.projectId);
const envConfig: FirebaseAppletConfig = {
  apiKey: clean(import.meta.env.VITE_FIREBASE_API_KEY || injectedEnv?.apiKey),
  authDomain:
    clean(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || injectedEnv?.authDomain) ||
    (envProjectId ? `${envProjectId}.firebaseapp.com` : ''),
  projectId: envProjectId,
  storageBucket:
    clean(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || injectedEnv?.storageBucket) ||
    (envProjectId ? `${envProjectId}.firebasestorage.app` : ''),
  messagingSenderId: clean(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || injectedEnv?.messagingSenderId
  ),
  appId: clean(import.meta.env.VITE_FIREBASE_APP_ID || injectedEnv?.appId),
  firestoreDatabaseId: normalizeDatabaseId(
    import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || injectedEnv?.firestoreDatabaseId
  ),
};

const firebaseConfig: FirebaseAppletConfig = localConfig || envConfig;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    const resolvedDatabaseId = normalizeDatabaseId(firebaseConfig.firestoreDatabaseId);
    appInstance = initializeApp(firebaseConfig);
    dbInstance =
      resolvedDatabaseId !== '(default)'
        ? getFirestore(appInstance, resolvedDatabaseId)
        : getFirestore(appInstance);
    authInstance = getAuth(appInstance);
  } catch (err) {
    console.warn('Firebase initialization skipped:', err);
  }
}

export const db = dbInstance as Firestore;
export const auth = authInstance as Auth | null;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'oyasordaniel@gmail.com';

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
      userId: authInstance?.currentUser?.uid ?? null,
      email: authInstance?.currentUser?.email ?? null,
      emailVerified: authInstance?.currentUser?.emailVerified ?? null,
      isAnonymous: authInstance?.currentUser?.isAnonymous ?? null,
      tenantId: authInstance?.currentUser?.tenantId ?? null,
      providerInfo:
        authInstance?.currentUser?.providerData?.map((provider) => ({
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

async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
