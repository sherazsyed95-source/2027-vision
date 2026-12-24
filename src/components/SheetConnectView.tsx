import {
  ArrowRight,
  FileSpreadsheet,
  FolderSearch,
  Link2,
  LogOut,
  Plus,
} from 'lucide-react';
import { useState } from 'react';
import type { ConnectedSpreadsheet } from '../types';
import { parseSpreadsheetId } from '../lib/sheetsApi';

interface SheetConnectViewProps {
  userEmail: string;
  existingSheets: ConnectedSpreadsheet[];
  isLoadingSheets: boolean;
  isConnecting: boolean;
  error: string | null;
  onCreateNew: (title: string, includeDefaultCategories: boolean) => Promise<void>;
  onConnectExisting: (spreadsheetId: string) => Promise<void>;
  onRefreshList: () => Promise<void>;
  onSignOut: () => void;
}

export function SheetConnectView({
  userEmail,
  existingSheets,
  isLoadingSheets,
  isConnecting,
  error,
  onCreateNew,
  onConnectExisting,
  onRefreshList,
  onSignOut,
}: SheetConnectViewProps) {
  const [title, setTitle] = useState('2027 Vision Tracker');
  const [includeCategories, setIncludeCategories] = useState(true);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseSpreadsheetId(urlInput);
    if (!id) {
      setUrlError('Enter a valid Google Sheets URL or spreadsheet ID.');
      return;
    }
    setUrlError(null);
    await onConnectExisting(id);
  };

  return (
    <div className="vision-backdrop min-h-dvh flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Set Up Your Google Sheet
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Signed in as <span className="text-slate-200">{userEmail}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {(error || urlError) && (
          <div className="vision-card-danger px-4 py-3 text-sm text-red-200">
            {error || urlError}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {/* Create new Google Sheet */}
          <div className="vision-card-gradient p-5 sm:p-6 flex flex-col">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-white">
              Create New Sheet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Creates a formatted 4-tab spreadsheet (Goals, Areas, Reviews, Config)
              in your Google Drive.
            </p>

            <div className="mt-4 space-y-3 flex-1">
              <label className="block">
                <span className="text-xs font-medium text-slate-300">
                  Spreadsheet Name
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
                  placeholder="2027 Vision Tracker"
                />
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeCategories}
                  onChange={(e) => setIncludeCategories(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-violet-500"
                />
                <span className="text-xs leading-relaxed text-slate-300">
                  Include 4 empty starter focus area rows (AI & Machine Learning,
                  Career Growth, Technical Skills, Health & Fitness) with zero goals
                </span>
              </label>
            </div>

            <button
              type="button"
              disabled={isConnecting || !title.trim()}
              onClick={() => void onCreateNew(title.trim(), includeCategories)}
              className="mt-5 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl vision-btn-primary text-sm font-semibold disabled:opacity-50 transition-all"
            >
              <Plus className="h-4 w-4" />
              {isConnecting ? 'Creating…' : 'Create & Connect'}
            </button>
          </div>

          {/* Connect existing spreadsheet by URL or ID */}
          <form onSubmit={handleLinkSubmit} className="vision-card p-5 sm:p-6 flex flex-col">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
              <Link2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-white">
              Connect Existing Sheet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Paste any Google Sheets URL or ID you own. Missing tabs are added
              automatically without erasing existing data.
            </p>

            <label className="block mt-4 flex-1">
              <span className="text-xs font-medium text-slate-300">
                Google Sheet URL or ID
              </span>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25"
                placeholder="https://docs.google.com/spreadsheets/d/…"
              />
            </label>

            <button
              type="submit"
              disabled={isConnecting || !urlInput.trim()}
              className="mt-5 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 text-sm font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 transition-colors"
            >
              <span>{isConnecting ? 'Connecting…' : 'Connect Sheet'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Previously created spreadsheets found in Drive */}
        <div className="vision-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FolderSearch className="h-4 w-4 text-violet-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                Spreadsheets Created with 2027 Vision
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void onRefreshList()}
              disabled={isLoadingSheets}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 disabled:opacity-50"
            >
              {isLoadingSheets ? 'Scanning…' : 'Refresh'}
            </button>
          </div>

          {isLoadingSheets ? (
            <div className="mt-4 space-y-2">
              <div className="h-11 rounded-xl bg-slate-800/60 animate-pulse" />
              <div className="h-11 rounded-xl bg-slate-800/40 animate-pulse" />
            </div>
          ) : existingSheets.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              No existing spreadsheets found yet. Create a new sheet above or paste a
              Google Sheets link.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-800/70">
              {existingSheets.map((sheet) => (
                <div
                  key={sheet.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {sheet.title}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {sheet.id}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isConnecting}
                    onClick={() => void onConnectExisting(sheet.id)}
                    className="min-h-[38px] rounded-lg border border-violet-500/40 bg-violet-500/12 px-3.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 whitespace-nowrap shrink-0"
                  >
                    Connect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
