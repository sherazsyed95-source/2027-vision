import {
  AlertTriangle,
  FileSpreadsheet,
  Fingerprint,
  KeyRound,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { verifyBiometricCredential, verifyPin, type VaultPreferences } from '../lib/biometric';
import type { SyncMetadata } from '../types';
import { ProgressRing } from './ProgressRing';

interface BiometricLockScreenProps {
  year: number;
  prefs: VaultPreferences;
  yearlyProgress: number;
  sync: SyncMetadata;
  neglectedAreaNames: string[];
  todayFocusText: string | null;
  onUnlock: () => void;
  onSignOut: () => void;
}

export function BiometricLockScreen({
  year,
  prefs,
  yearlyProgress,
  sync,
  neglectedAreaNames,
  todayFocusText,
  onUnlock,
  onSignOut,
}: BiometricLockScreenProps) {
  const [status, setStatus] = useState<'idle' | 'verifying' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPinMode, setShowPinMode] = useState(!prefs.credentialId && Boolean(prefs.pinHash));
  const [pinInput, setPinInput] = useState('');

  // Real calendar progress for the selected year
  const now = new Date();
  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year + 1, 0, 1);
  const totalDays = Math.round((endOfYear.getTime() - startOfYear.getTime()) / 86400000);
  const rawDay = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const currentDay = Math.max(0, Math.min(totalDays, rawDay));
  const timelinePercent = Math.round((currentDay / totalDays) * 100);
  const currentQuarter =
    now.getFullYear() === year
      ? `Q${Math.floor(now.getMonth() / 3) + 1}`
      : now.getFullYear() < year
        ? 'Pre-Year'
        : 'Completed';

  const handleBiometricUnlock = async () => {
    if (!prefs.credentialId) {
      setShowPinMode(true);
      return;
    }
    setStatus('verifying');
    setErrorMsg(null);
    try {
      const ok = await verifyBiometricCredential(prefs.credentialId);
      if (ok) {
        onUnlock();
      } else {
        setStatus('error');
        setErrorMsg('Biometric check did not succeed. Try again or use passcode.');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Fingerprint prompt cancelled or unavailable. Try again or use passcode.');
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prefs.pinHash) {
      onUnlock();
      return;
    }
    setStatus('verifying');
    setErrorMsg(null);
    const ok = await verifyPin(pinInput, prefs.pinHash);
    if (ok) {
      setPinInput('');
      onUnlock();
    } else {
      setStatus('error');
      setErrorMsg('Incorrect passcode. Please try again.');
    }
  };

  return (
    <div className="vision-backdrop min-h-dvh flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        {/* Header gradient banner matching Screen 1 of reference image */}
        <div className="vision-card-gradient px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-white">
              {year} FOCUS
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>Biometric Lock Active · Secure</span>
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/30">
            <Fingerprint className="h-5 w-5" />
          </div>
        </div>

        {/* Center fingerprint vault sensor card */}
        <div className="vision-card px-6 py-8 text-center">
          {!showPinMode ? (
            <>
              <button
                type="button"
                onClick={() => void handleBiometricUnlock()}
                disabled={status === 'verifying'}
                aria-label="Touch sensor to unlock"
                className="group relative mx-auto flex h-36 w-36 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <span className="absolute inset-0 rounded-full border border-sky-400/25 bg-gradient-to-br from-sky-500/10 via-indigo-500/10 to-violet-600/15 transition-transform duration-300 group-hover:scale-105" />
                <span className="absolute inset-3 rounded-full border border-violet-400/35" />
                <span className="absolute inset-6 rounded-full border border-sky-400/45 shadow-[0_0_28px_rgba(56,189,248,0.28)]" />
                <Fingerprint
                  className={`relative h-14 w-14 text-violet-300 transition-colors group-hover:text-sky-300 ${
                    status === 'verifying' ? 'animate-pulse text-sky-300' : ''
                  }`}
                />
              </button>

              <p className="mt-5 font-display text-base font-semibold text-white">
                {status === 'verifying'
                  ? 'Verifying Biometrics…'
                  : 'Touch Sensor to Quick-Unlock'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Protected Personal Vault · Google Sheets Live Sync
              </p>

              {errorMsg && (
                <p className="mt-3 text-xs text-amber-300">{errorMsg}</p>
              )}

              {prefs.pinHash && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPinMode(true);
                    setErrorMsg(null);
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Use Passcode Instead
                </button>
              )}
            </>
          ) : (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 border border-violet-500/30 text-violet-300">
                <KeyRound className="h-7 w-7" />
              </div>
              <div>
                <p className="font-display text-base font-semibold text-white">
                  Enter Vault Passcode
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Unlock your {year} Vision tracker
                </p>
              </div>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Passcode"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-center text-lg tracking-widest text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
              />
              {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl vision-btn-primary text-sm font-semibold"
              >
                Unlock Vault
              </button>
              {prefs.credentialId && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPinMode(false);
                    setErrorMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  <Fingerprint className="h-3.5 w-3.5" />
                  Use Fingerprint Instead
                </button>
              )}
            </form>
          )}
        </div>

        {/* Timeline card */}
        <div className="vision-card px-4 py-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-200">
              {year} Timeline: {currentQuarter} Day {currentDay} / {totalDays}
            </span>
            <span className="font-mono text-slate-400 tabular-nums">
              {timelinePercent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
            <div
              className="h-full rounded-full vision-progress-gradient transition-all duration-500"
              style={{ width: `${timelinePercent}%` }}
            />
          </div>
        </div>

        {/* 2-col summary matching Screen 1 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="vision-card p-4 flex flex-col items-center justify-center">
            <p className="text-xs font-medium text-slate-300 mb-2">Yearly Progress</p>
            <ProgressRing
              percent={yearlyProgress}
              size={92}
              strokeWidth={8}
              label={`${Math.round(yearlyProgress)}%`}
              sublabel="Complete"
              variant="violet"
            />
          </div>
          <div className="vision-card p-4 flex flex-col items-center justify-center text-center">
            <p className="text-xs font-medium text-emerald-400 mb-3">
              {sync.status === 'synced'
                ? 'Synchronized'
                : sync.status === 'syncing'
                  ? 'Syncing…'
                  : sync.status === 'offline'
                    ? 'Offline'
                    : 'Sheets Ready'}
            </p>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              {sync.lastSyncedAt ? 'Live Connected' : 'Awaiting Sync'}
            </p>
          </div>
        </div>

        {/* Real neglected areas alert */}
        {neglectedAreaNames.length > 0 && (
          <div className="vision-card-danger px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-red-300">
                  Neglected Areas Alert
                </p>
                <p className="mt-0.5 text-xs text-amber-200/90">
                  {neglectedAreaNames.slice(0, 2).join(', ')}
                  {neglectedAreaNames.length > 2
                    ? ` +${neglectedAreaNames.length - 2} more`
                    : ''}{' '}
                  needs focus
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Real Today's Focus card */}
        {todayFocusText && (
          <div className="vision-card px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <Target className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">Today's Focus</p>
                <p className="mt-0.5 text-xs text-slate-300 truncate">
                  {todayFocusText}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            Sign out of Google account
          </button>
        </div>
      </div>
    </div>
  );
}
