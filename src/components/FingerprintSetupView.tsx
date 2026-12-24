import {
  Check,
  Copy,
  FileSpreadsheet,
  Fingerprint,
  KeyRound,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  generateAppsScriptCode,
  generateRandomSyncKey,
  type AppsScriptBridgeConfig,
} from '../lib/appsScriptTemplate';
import {
  hashPin,
  isBiometricSupported,
  registerBiometricCredential,
  type VaultPreferences,
} from '../lib/biometric';
import { PWAInstallButton } from './PWAInstallButton';

interface FingerprintSetupViewProps {
  existingBridge: AppsScriptBridgeConfig | null;
  vaultPrefs: VaultPreferences;
  isConnecting: boolean;
  error: string | null;
  onUpdateVaultPrefs: (next: VaultPreferences) => void;
  onConnectBridge: (cfg: AppsScriptBridgeConfig) => Promise<void>;
  onFallbackGoogleSignIn?: () => void;
}

export function FingerprintSetupView({
  existingBridge,
  vaultPrefs,
  isConnecting,
  error,
  onUpdateVaultPrefs,
  onConnectBridge,
  onFallbackGoogleSignIn,
}: FingerprintSetupViewProps) {
  const [ownerName, setOwnerName] = useState(existingBridge?.ownerName || 'Arifa Batool');
  const [syncKey, setSyncKey] = useState(
    existingBridge?.syncKey || generateRandomSyncKey()
  );
  const [webAppUrl, setWebAppUrl] = useState(existingBridge?.webAppUrl || '');
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioStatus, setBioStatus] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    void isBiometricSupported().then(setBioSupported);
  }, []);

  const scriptCode = generateAppsScriptCode(syncKey);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(scriptCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setShowCode(true);
    }
  };

  const handleEnrollFingerprint = async () => {
    setBioStatus(null);
    try {
      const credId = await registerBiometricCredential(`${ownerName.toLowerCase().replace(/\s+/g, '')}@2027vision`);
      onUpdateVaultPrefs({
        ...vaultPrefs,
        lockEnabled: true,
        credentialId: credId,
      });
      setBioStatus('Fingerprint lock enabled!');
    } catch {
      setBioStatus('Biometrics unavailable or cancelled here — you can set a backup passcode below.');
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length < 4) {
      setPinStatus('Enter at least 4 digits.');
      return;
    }
    const hashed = await hashPin(pinInput.trim());
    onUpdateVaultPrefs({
      ...vaultPrefs,
      lockEnabled: true,
      pinHash: hashed,
    });
    setPinInput('');
    setPinStatus('Passcode saved!');
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = webAppUrl.trim();
    if (!cleaned.startsWith('https://script.google.com/')) {
      setLocalError('Paste the Google Apps Script Web App URL starting with https://script.google.com/...');
      return;
    }
    setLocalError(null);
    await onConnectBridge({
      webAppUrl: cleaned,
      syncKey: syncKey.trim(),
      ownerName: ownerName.trim() || 'Arifa Batool',
    });
  };

  return (
    <div className="vision-backdrop min-h-dvh flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg space-y-4">
        {/* Header card matching reference Screen 1 */}
        <div className="vision-card-gradient px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-white">
              2027 VISION
            </h1>
            <p className="mt-0.5 text-xs text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>Private Vault · {ownerName || 'Arifa Batool'}</span>
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/35 text-violet-300">
            <Fingerprint className="h-6 w-6" />
          </div>
        </div>

        {/* Step 1: Fingerprint / Passcode Setup (No Google Login required!) */}
        <section className="vision-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                1. Fingerprint Access Only
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                No Google Login needed inside the APK. Protect your goals with your own fingerprint{bioSupported ? '' : ' or passcode'}.
              </p>
            </div>
            {(vaultPrefs.credentialId || vaultPrefs.pinHash) && (
              <span className="text-[11px] font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                Active
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleEnrollFingerprint()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl vision-btn-primary px-4 text-xs font-semibold"
            >
              <Fingerprint className="h-4 w-4" />
              {vaultPrefs.credentialId ? 'Re-enroll Fingerprint' : 'Enable Fingerprint Lock'}
            </button>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Your name"
              className="min-h-[42px] flex-1 min-w-[140px] rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          {bioStatus && <p className="text-xs text-sky-300">{bioStatus}</p>}

          <form onSubmit={handleSavePin} className="flex items-center gap-2 pt-2 border-t border-slate-800/70">
            <KeyRound className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={vaultPrefs.pinHash ? 'Change backup passcode' : 'Optional backup PIN (4+ digits)'}
              className="min-h-[38px] flex-1 rounded-lg border border-slate-700/80 bg-slate-950/80 px-3 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[38px] rounded-lg border border-sky-500/40 bg-sky-500/12 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap shrink-0"
            >
              Save PIN
            </button>
          </form>
          {pinStatus && <p className="text-xs text-emerald-300">{pinStatus}</p>}
        </section>

        {/* Step 2: Login-Free Two-Way Google Sheets Bridge */}
        <form onSubmit={handleConnectSubmit} className="vision-card p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                2. Connect Your Google Sheet (No Login!)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Paste this 1-time script inside your Google Sheet so your APK syncs directly as <strong className="text-slate-200">iamarifabatool@gmail.com</strong> without any Google sign-in error.
              </p>
            </div>
          </div>

          <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 leading-relaxed">
            <li>Open your Google Sheet → click <strong className="text-white">Extensions → Apps Script</strong>.</li>
            <li>Delete the starter code, tap <strong className="text-white">Copy Script</strong> below, and paste it in.</li>
            <li>Click <strong className="text-white">Deploy → New deployment → Web app</strong> (Execute as: <strong className="text-white">Me</strong>, Who has access: <strong className="text-white">Anyone</strong>).</li>
            <li>Copy the <strong className="text-white">Web app URL</strong> and paste it below.</li>
          </ol>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Script Copied!' : 'Copy Apps Script Code'}
            </button>

            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              className="min-h-[40px] rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 text-xs text-slate-300 hover:text-white"
            >
              {showCode ? 'Hide Code' : 'Preview Code'}
            </button>
          </div>

          {showCode && (
            <textarea
              readOnly
              rows={7}
              value={scriptCode}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-[10px] text-slate-300 focus:outline-none"
            />
          )}

          <div className="space-y-2.5">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">
                Google Apps Script Web App URL *
              </span>
              <input
                type="url"
                required
                value={webAppUrl}
                onChange={(e) => {
                  setWebAppUrl(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="https://script.google.com/macros/s/…/exec"
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">
                Sync Secret Key (embedded in script above)
              </span>
              <input
                type="text"
                value={syncKey}
                onChange={(e) => setSyncKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2 font-mono text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
              />
            </label>
          </div>

          {(error || localError) && (
            <div className="vision-card-danger px-3.5 py-2.5 text-xs text-red-200">
              {error || localError}
            </div>
          )}

          <button
            type="submit"
            disabled={isConnecting || !webAppUrl.trim()}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl vision-btn-primary text-sm font-semibold disabled:opacity-50"
          >
            <Link2 className="h-4 w-4" />
            {isConnecting ? 'Connecting to Google Sheet…' : 'Connect & Open 2027 Vision'}
          </button>

          <PWAInstallButton fullWidth />

          {onFallbackGoogleSignIn && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={onFallbackGoogleSignIn}
                className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
              >
                Or connect via Google Sign-In instead (web browser only)
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
