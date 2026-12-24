import {
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  hashPin,
  isBiometricSupported,
  registerBiometricCredential,
  type VaultPreferences,
} from '../lib/biometric';
import type {
  AppSettings,
  ConnectedSpreadsheet,
  SyncConflict,
  SyncMetadata,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  userEmail: string;
  spreadsheet: ConnectedSpreadsheet;
  sync: SyncMetadata;
  conflicts: SyncConflict[];
  settings: AppSettings;
  vaultPrefs: VaultPreferences;
  onSyncNow: () => void;
  onImportRoadmap: () => void;
  onOpenConflicts: () => void;
  onDisconnectSheet: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateVaultPrefs: (next: VaultPreferences) => void;
  onLockNow: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  userEmail,
  spreadsheet,
  sync,
  conflicts,
  settings,
  vaultPrefs,
  onSyncNow,
  onImportRoadmap,
  onOpenConflicts,
  onDisconnectSheet,
  onUpdateSettings,
  onUpdateVaultPrefs,
  onLockNow,
  onSignOut,
}: SettingsViewProps) {
  const [bioSupported, setBioSupported] = useState(false);
  const [bioNotice, setBioNotice] = useState<string | null>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  useEffect(() => {
    void isBiometricSupported().then(setBioSupported);
  }, []);

  const handleEnrollBiometric = async () => {
    setBioNotice(null);
    try {
      const credId = await registerBiometricCredential(userEmail);
      onUpdateVaultPrefs({
        ...vaultPrefs,
        lockEnabled: true,
        credentialId: credId,
      });
      setBioNotice('Fingerprint / Biometric lock enrolled successfully.');
    } catch {
      setBioNotice(
        'Could not register device biometrics (cancelled or unsupported in this browser frame). You can set a passcode below.'
      );
    }
  };

  const handleRemoveBiometric = () => {
    const nextEnabled = Boolean(vaultPrefs.pinHash) && vaultPrefs.lockEnabled;
    onUpdateVaultPrefs({
      ...vaultPrefs,
      credentialId: null,
      lockEnabled: nextEnabled,
    });
    setBioNotice('Biometric credential removed.');
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinDraft.trim();
    if (cleaned.length < 4) {
      setPinNotice('Enter at least 4 digits/characters for your passcode.');
      return;
    }
    const hashed = await hashPin(cleaned);
    onUpdateVaultPrefs({
      ...vaultPrefs,
      pinHash: hashed,
      lockEnabled: true,
    });
    setPinDraft('');
    setPinNotice('Vault passcode saved and lock enabled.');
  };

  const handleClearPin = () => {
    const nextEnabled = Boolean(vaultPrefs.credentialId) && vaultPrefs.lockEnabled;
    onUpdateVaultPrefs({
      ...vaultPrefs,
      pinHash: null,
      lockEnabled: nextEnabled,
    });
    setPinNotice('Passcode removed.');
  };

  return (
    <div className="space-y-4 sm:space-y-5 max-w-3xl">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Settings</h2>
        <p className="text-xs text-slate-400">
          Manage Google Sheets two-way sync, biometric vault security, and app preferences.
        </p>
      </div>

      {/* Connected Google Sheet Card */}
      <section className="vision-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-white truncate">
                {spreadsheet.title}
              </h3>
              <p className="text-xs text-slate-400 font-mono truncate mt-0.5">
                {spreadsheet.id}
              </p>
              <p className="mt-1 text-xs text-emerald-300">
                {sync.lastSyncedAt
                  ? `Last synced ${new Date(sync.lastSyncedAt).toLocaleString()}`
                  : 'Connected — waiting for sync'}
              </p>
            </div>
          </div>
        </div>

        {(sync.duplicateIdsResolved > 0 || sync.newRowsImportedFromSheet > 0) && (
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-300">
            Latest sync: {sync.newRowsImportedFromSheet} row(s) pulled from Google Sheets
            {sync.duplicateIdsResolved > 0 &&
              ` · ${sync.duplicateIdsResolved} duplicate ID(s) deduplicated`}
          </div>
        )}

        {conflicts.length > 0 && (
          <div className="vision-card-amber px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span>{conflicts.length} simultaneous edit conflict(s) detected.</span>
            </div>
            <button
              type="button"
              onClick={onOpenConflicts}
              className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Resolve
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSyncNow}
            disabled={sync.status === 'syncing'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl vision-btn-primary px-4 text-xs font-semibold disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${sync.status === 'syncing' ? 'animate-spin' : ''}`}
            />
            {sync.status === 'syncing' ? 'Syncing…' : 'Sync Now'}
          </button>

          <a
            href={spreadsheet.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in Google Sheets
          </a>

          <button
            type="button"
            onClick={onDisconnectSheet}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Unlink className="h-3.5 w-3.5" />
            Switch Sheet
          </button>

          <button
            type="button"
            onClick={onImportRoadmap}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-500/45 bg-violet-500/12 px-3.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/22"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Import 66 Saved Goals
          </button>
        </div>
      </section>

      {/* Sync Preferences */}
      <section className="vision-card p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-white">
          Sync & Planner Preferences
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-300">
              Auto-Sync Interval
            </span>
            <select
              value={settings.autoSyncIntervalSec}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  autoSyncIntervalSec: Number(e.target.value),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              <option value={15}>Every 15 seconds</option>
              <option value={30}>Every 30 seconds</option>
              <option value={60}>Every 60 seconds</option>
              <option value={0}>Manual sync only</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Default Year</span>
            <select
              value={settings.defaultYear}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultYear: Number(e.target.value),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {[2026, 2027, 2028, 2029, 2030].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Biometric Fingerprint Lock Card */}
      <section className="vision-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300">
              <Fingerprint className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Fingerprint & Vault Lock
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {bioSupported
                  ? 'Platform biometric sensor detected on this device.'
                  : 'Use your device biometric prompt where supported, or configure a backup passcode.'}
              </p>
            </div>
          </div>

          {(vaultPrefs.credentialId || vaultPrefs.pinHash) && (
            <button
              type="button"
              onClick={onLockNow}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/12 px-3 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 whitespace-nowrap shrink-0"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock Now
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!vaultPrefs.credentialId ? (
            <button
              type="button"
              onClick={() => void handleEnrollBiometric()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl vision-btn-primary px-4 text-xs font-semibold"
            >
              <Fingerprint className="h-4 w-4" />
              Enable Fingerprint Unlock
            </button>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Fingerprint enrolled
              </span>
              <button
                type="button"
                onClick={handleRemoveBiometric}
                className="min-h-[38px] rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 text-xs text-slate-300 hover:text-white"
              >
                Remove Fingerprint
              </button>
            </>
          )}
        </div>

        {bioNotice && <p className="text-xs text-sky-300">{bioNotice}</p>}

        {/* Passcode fallback */}
        <form
          onSubmit={handleSavePin}
          className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <label className="block flex-1">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-sky-400" />
              {vaultPrefs.pinHash ? 'Change Vault Passcode' : 'Set Backup Vault Passcode'}
            </span>
            <input
              type="password"
              inputMode="numeric"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value)}
              placeholder="4–8 digits"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[42px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap shrink-0"
            >
              Save Passcode
            </button>
            {vaultPrefs.pinHash && (
              <button
                type="button"
                onClick={handleClearPin}
                className="min-h-[42px] rounded-xl border border-slate-700/80 px-3 text-xs text-slate-400 hover:text-white"
              >
                Remove
              </button>
            )}
          </div>
        </form>
        {pinNotice && <p className="text-xs text-sky-300">{pinNotice}</p>}

        {(vaultPrefs.credentialId || vaultPrefs.pinHash) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={vaultPrefs.lockEnabled}
                onChange={(e) =>
                  onUpdateVaultPrefs({
                    ...vaultPrefs,
                    lockEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-violet-500"
              />
              <span className="text-xs text-slate-300">
                Require lock when opening app
              </span>
            </label>

            <label className="flex items-center justify-between gap-3 text-xs text-slate-300">
              <span>Auto-lock after inactivity</span>
              <select
                value={vaultPrefs.autoLockMinutes}
                onChange={(e) =>
                  onUpdateVaultPrefs({
                    ...vaultPrefs,
                    autoLockMinutes: Number(e.target.value),
                  })
                }
                className="rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1.5 text-xs text-white"
              >
                <option value={1}>1 min</option>
                <option value={5}>5 min</option>
                <option value={15}>15 min</option>
                <option value={0}>Never</option>
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Install & Account Card */}
      <section className="vision-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-white">
            Signed in as {userEmail}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Access tokens stay strictly in memory and are cleared on sign out.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 text-xs font-semibold text-red-300 hover:bg-red-500/20 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </section>
    </div>
  );
}
