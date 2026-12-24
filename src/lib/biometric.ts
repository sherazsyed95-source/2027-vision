const STORAGE_KEY = 'vision2027_vault_prefs';

export interface VaultPreferences {
  lockEnabled: boolean;
  credentialId: string | null; // Base64URL WebAuthn ID or 'native_biometric' for Android APK
  pinHash: string | null; // SHA-256 hex hash of fallback passcode
  autoLockMinutes: number; // 0 = never
}

interface NativeBiometricPlugin {
  isAvailable: () => Promise<{ isAvailable: boolean }>;
  verifyIdentity: (options: {
    reason?: string;
    title?: string;
    subtitle?: string;
    description?: string;
  }) => Promise<void>;
}

interface CapacitorBioBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    NativeBiometric?: NativeBiometricPlugin;
  };
}

function getNativeBiometricPlugin(): NativeBiometricPlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Capacitor?: CapacitorBioBridge };
  if (!w.Capacitor?.isNativePlatform?.()) return null;
  return w.Capacitor.Plugins?.NativeBiometric ?? null;
}

const DEFAULT_PREFS: VaultPreferences = {
  lockEnabled: false,
  credentialId: null,
  pinHash: null,
  autoLockMinutes: 5,
};

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBuffer(base64Url: string): ArrayBuffer {
  const pad = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function getVaultPreferences(): VaultPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<VaultPreferences>;
    return {
      lockEnabled: Boolean(parsed.lockEnabled),
      credentialId: typeof parsed.credentialId === 'string' ? parsed.credentialId : null,
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : null,
      autoLockMinutes:
        typeof parsed.autoLockMinutes === 'number' ? parsed.autoLockMinutes : 5,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveVaultPreferences(prefs: VaultPreferences): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export async function isBiometricSupported(): Promise<boolean> {
  const nativeBio = getNativeBiometricPlugin();
  if (nativeBio) {
    try {
      const res = await nativeBio.isAvailable();
      return Boolean(res.isAvailable);
    } catch {
      return false;
    }
  }

  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !==
      'function'
  ) {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`vision2027-pin:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPin(pin: string, expectedHash: string): Promise<boolean> {
  const actual = await hashPin(pin);
  return actual === expectedHash;
}

export async function registerBiometricCredential(userEmail: string): Promise<string> {
  // Native Android APK biometric enrollment
  const nativeBio = getNativeBiometricPlugin();
  if (nativeBio) {
    const avail = await nativeBio.isAvailable();
    if (!avail.isAvailable) {
      throw new Error('No biometric sensor available on this Android device.');
    }
    await nativeBio.verifyIdentity({
      title: 'Enable Fingerprint Lock',
      subtitle: '2027 Vision Vault',
      reason: 'Confirm your fingerprint to protect 2027 Vision',
    });
    return 'native_biometric';
  }

  // Web / PWA / TWA WebAuthn enrollment
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = new TextEncoder().encode(userEmail || 'vision-user');

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: '2027 Vision',
      },
      user: {
        id: userId,
        name: userEmail || 'user@2027vision',
        displayName: userEmail || '2027 Vision User',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('Biometric registration was cancelled.');
  }

  return bufferToBase64Url(credential.rawId);
}

export async function verifyBiometricCredential(credentialId: string): Promise<boolean> {
  // Native Android APK fingerprint prompt
  const nativeBio = getNativeBiometricPlugin();
  if (nativeBio || credentialId === 'native_biometric') {
    if (!nativeBio) return false;
    await nativeBio.verifyIdentity({
      title: 'Unlock 2027 Vision',
      subtitle: 'Protected Personal Vault',
      reason: 'Touch sensor to unlock your goals',
    });
    return true;
  }

  // Web / PWA / TWA WebAuthn verification
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: base64UrlToBuffer(credentialId),
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  return Boolean(assertion);
}
