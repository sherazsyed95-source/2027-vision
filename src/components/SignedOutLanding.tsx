import { FileSpreadsheet, Fingerprint, RefreshCw, ShieldCheck } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="vision-backdrop min-h-dvh flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Top focus badge matching reference screen 1 */}
        <div className="vision-card-gradient px-5 py-4 flex items-center justify-between">
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-white">
              2027 VISION
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Personal Goals · Two-Way Google Sheets Sync
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/30">
            <Fingerprint className="h-6 w-6" />
          </div>
        </div>

        {/* Main connect card */}
        <div className="vision-card p-6 sm:p-8 text-center">
          {/* Signature concentric glowing ring visual */}
          <div className="mx-auto mb-6 relative flex h-32 w-32 items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-sky-400/20 bg-gradient-to-br from-sky-500/10 via-violet-500/10 to-purple-500/10" />
            <div className="absolute inset-3 rounded-full border border-violet-400/30" />
            <div className="absolute inset-6 rounded-full border border-sky-400/35" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky-500/20 to-violet-600/25 border border-violet-400/45 shadow-lg shadow-violet-900/40">
              <FileSpreadsheet className="h-7 w-7 text-emerald-400" />
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Connect Google Sheets
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Sign in with your Google account to create or link your personal{' '}
            <span className="text-white font-medium">2027 Vision</span> spreadsheet.
            Your goals, focus areas, quarterly plans, and reviews stay live-synced in
            both directions—no local lock-in, no sample data.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5 text-left">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800/80 p-3">
              <RefreshCw className="h-4 w-4 text-sky-400 mb-1.5" />
              <p className="text-xs font-semibold text-white">Two-Way</p>
              <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                Live Sheet sync
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800/80 p-3">
              <Fingerprint className="h-4 w-4 text-violet-400 mb-1.5" />
              <p className="text-xs font-semibold text-white">Biometric</p>
              <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                Fingerprint lock
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800/80 p-3">
              <ShieldCheck className="h-4 w-4 text-emerald-400 mb-1.5" />
              <p className="text-xs font-semibold text-white">Your Data</p>
              <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                Owned in Drive
              </p>
            </div>
          </div>

          {notice && (
            <div className="mt-5 vision-card-danger px-4 py-3 text-left text-xs leading-relaxed text-red-200">
              {notice}
            </div>
          )}

          <div className="mt-7 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="gsi-material-button w-full"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-5 w-5 shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isSigningIn ? 'Connecting…' : 'Sign in with Google'}</span>
            </button>

            <PWAInstallButton fullWidth />
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
            Requests access only to your Google Sheets and spreadsheets created with
            this app in Google Drive.
          </p>
        </div>
      </div>
    </div>
  );
}
