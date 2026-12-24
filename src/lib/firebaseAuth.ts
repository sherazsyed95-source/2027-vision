import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

interface CapacitorGoogleAuthResult {
  authentication?: {
    accessToken?: string;
    idToken?: string;
  };
  accessToken?: string;
  idToken?: string;
  email?: string;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    GoogleAuth?: {
      initialize?: (options?: Record<string, unknown>) => Promise<void>;
      signIn: () => Promise<CapacitorGoogleAuthResult>;
      signOut?: () => Promise<void>;
    };
  };
}

function getCapacitor(): CapacitorBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Capacitor?: CapacitorBridge };
  return w.Capacitor ?? null;
}

export function isNativeAndroidApk(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.());
}

export function hasNativeGoogleAuthPlugin(): boolean {
  return Boolean(getCapacitor()?.Plugins?.GoogleAuth?.signIn);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
let nativeGoogleAuthInitialized = false;
// Strictly in-memory OAuth access token cache (never persisted to localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

async function ensureNativeGoogleAuthInit(): Promise<void> {
  if (nativeGoogleAuthInitialized) return;
  const plugin = getCapacitor()?.Plugins?.GoogleAuth;
  if (!plugin?.initialize) {
    nativeGoogleAuthInitialized = true;
    return;
  }
  await plugin.initialize({
    clientId: firebaseConfig.oAuthClientId,
    scopes: ['profile', 'email', ...WORKSPACE_SCOPES],
    grantOfflineAccess: false,
  });
  nativeGoogleAuthInitialized = true;
}

export function initAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  let disposed = false;

  // Handle redirect completion (used automatically on mobile browsers / TWA when popup is blocked)
  void getRedirectResult(auth)
    .then((result) => {
      if (disposed || !result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        onAuthSuccess?.(result.user, credential.accessToken);
      }
    })
    .catch((err) => {
      console.error('Redirect auth check failed:', err);
    });

  const unsubscribe = onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });

  return () => {
    disposed = true;
    unsubscribe();
  };
}

export async function googleSignIn(): Promise<{ user: User; accessToken: string } | null> {
  try {
    isSigningIn = true;

    // 1) Native Capacitor Android APK path (avoids disallowed_useragent in WebView)
    if (isNativeAndroidApk()) {
      const plugin = getCapacitor()?.Plugins?.GoogleAuth;
      if (!plugin?.signIn) {
        throw new Error(
          'Native Google Sign-In plugin is missing. Install @codetrix-studio/capacitor-google-auth and run npx cap sync android (see ANDROID_APK_SETUP.md).'
        );
      }
      await ensureNativeGoogleAuthInit();
      let nativeUser: CapacitorGoogleAuthResult;
      try {
        nativeUser = await plugin.signIn();
      } catch (nativeErr: unknown) {
        const msg =
          typeof nativeErr === 'object' && nativeErr !== null
            ? JSON.stringify(nativeErr)
            : String(nativeErr);
        throw new Error(`Native Google Sign-In failed: ${msg}`);
      }
      const idToken = nativeUser.authentication?.idToken ?? nativeUser.idToken;
      const accessToken = nativeUser.authentication?.accessToken ?? nativeUser.accessToken;

      if (!accessToken) {
        throw new Error('Native Google Sign-In did not return a Sheets access token.');
      }

      const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken);
      const firebaseResult = await signInWithCredential(auth, credential);
      cachedAccessToken = accessToken;
      return { user: firebaseResult.user, accessToken };
    }

    // 2) Web / PWA / PWABuilder Trusted Web Activity path
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Google sign-in did not return an access token.');
      }
      cachedAccessToken = credential.accessToken;
      return { user: result.user, accessToken: cachedAccessToken };
    } catch (popupErr: unknown) {
      const code =
        typeof popupErr === 'object' && popupErr !== null && 'code' in popupErr
          ? String((popupErr as { code?: unknown }).code)
          : '';
      // Gracefully fall back to redirect flow inside mobile browsers / TWAs where popups are blocked
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw popupErr;
    }
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedToken(): void {
  cachedAccessToken = null;
}

export async function logout(): Promise<void> {
  if (isNativeAndroidApk()) {
    try {
      await getCapacitor()?.Plugins?.GoogleAuth?.signOut?.();
    } catch {
      // ignore native signOut error
    }
  }
  await auth.signOut();
  cachedAccessToken = null;
}
