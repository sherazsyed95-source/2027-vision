import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Bell,
  Calendar,
  ExternalLink,
  FileSpreadsheet,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Plus,
  RefreshCw,
  Settings,
  Shapes,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AreaModal } from './components/AreaModal';
import { AreasView } from './components/AreasView';
import { BiometricLockScreen } from './components/BiometricLockScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ConflictModal } from './components/ConflictModal';
import { DashboardView } from './components/DashboardView';
import { FingerprintSetupView } from './components/FingerprintSetupView';
import { GoalModal } from './components/GoalModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuartersView } from './components/QuartersView';
import { ReviewsView } from './components/ReviewsView';
import { SettingsView } from './components/SettingsView';
import { SheetConnectView } from './components/SheetConnectView';
import { SignedOutLanding } from './components/SignedOutLanding';
import { SyncBadge } from './components/SyncBadge';
import { buildUserRoadmap2027 } from './data/roadmapImport2027';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  getSavedAppsScriptBridge,
  saveAppsScriptBridge,
  type AppsScriptBridgeConfig,
} from './lib/appsScriptTemplate';
import {
  getVaultPreferences,
  saveVaultPreferences,
  type VaultPreferences,
} from './lib/biometric';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/firebaseAuth';
import {
  AuthExpiredError,
  createRecordId,
  createVisionSpreadsheet,
  ensureVisionTabs,
  findExistingVisionSheets,
  pullSheetSnapshot,
  pullViaAppsScript,
  pushViaAppsScript,
  reconcileDatasets,
  writeDatasetToSheet,
} from './lib/sheetsApi';
import type {
  AppSettings,
  ConfirmDialogState,
  ConnectedSpreadsheet,
  FocusAreaRecord,
  GoalRecord,
  NavTab,
  Quarter,
  QuarterReviewRecord,
  SyncConflict,
  SyncMetadata,
  VisionDataset,
} from './types';

const SHEET_POINTER_KEY = 'vision2027_sheet_pointer';
const SETTINGS_KEY = 'vision2027_settings';

const EMPTY_DATASET: VisionDataset = {
  goals: [],
  areas: [],
  reviews: [],
  config: [],
};

const DEFAULT_SETTINGS: AppSettings = {
  autoSyncIntervalSec: 30,
  defaultYear: 2027,
  autoLockMinutes: 5,
};

function getSavedSheetPointer(): ConnectedSpreadsheet | null {
  try {
    const raw = localStorage.getItem(SHEET_POINTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConnectedSpreadsheet;
    if (parsed?.id && parsed?.url) return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveSheetPointer(sheet: ConnectedSpreadsheet | null): void {
  if (!sheet) {
    localStorage.removeItem(SHEET_POINTER_KEY);
  } else {
    localStorage.setItem(SHEET_POINTER_KEY, JSON.stringify(sheet));
  }
}

function getSavedSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      autoSyncIntervalSec:
        typeof parsed.autoSyncIntervalSec === 'number' ? parsed.autoSyncIntervalSec : 30,
      defaultYear: typeof parsed.defaultYear === 'number' ? parsed.defaultYear : 2027,
      autoLockMinutes:
        typeof parsed.autoLockMinutes === 'number' ? parsed.autoLockMinutes : 5,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function getCurrentQuarterForYear(year: number): Quarter {
  const now = new Date();
  if (now.getFullYear() === year) {
    const q = Math.floor(now.getMonth() / 3) + 1;
    return `Q${q}` as Quarter;
  }
  return 'Q1';
}

function buildStarterFocusAreas(): FocusAreaRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: createRecordId('area'),
      name: 'AI & Machine Learning',
      icon: 'cpu',
      priority: 'HIGH',
      targetSummary: '',
      color: '#8b5cf6',
      updatedAt: now,
      deleted: false,
    },
    {
      id: createRecordId('area'),
      name: 'Career Growth',
      icon: 'briefcase',
      priority: 'HIGH',
      targetSummary: '',
      color: '#38bdf8',
      updatedAt: now,
      deleted: false,
    },
    {
      id: createRecordId('area'),
      name: 'Technical Skills',
      icon: 'wrench',
      priority: 'MEDIUM',
      targetSummary: '',
      color: '#6366f1',
      updatedAt: now,
      deleted: false,
    },
    {
      id: createRecordId('area'),
      name: 'Health & Fitness',
      icon: 'heart',
      priority: 'HIGH',
      targetSummary: '',
      color: '#f59e0b',
      updatedAt: now,
      deleted: false,
    },
  ];
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'areas', label: 'Areas', icon: Shapes },
  { id: 'quarters', label: 'Quarters', icon: Calendar },
  { id: 'reviews', label: 'Reviews', icon: MessageSquareText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const isOnline = useOnlineStatus();

  // Auth & Login-free Apps Script Vault state (defaults to Fingerprint-Only mode!)
  const [bridge, setBridge] = useState<AppsScriptBridgeConfig | null>(() =>
    getSavedAppsScriptBridge()
  );
  const [useLegacyOAuth, setUseLegacyOAuth] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Sheet connection state
  const [spreadsheet, setSpreadsheet] = useState<ConnectedSpreadsheet | null>(() =>
    getSavedSheetPointer()
  );
  const [existingSheets, setExistingSheets] = useState<ConnectedSpreadsheet[]>([]);
  const [isLoadingSheetsList, setIsLoadingSheetsList] = useState(false);
  const [isConnectingSheet, setIsConnectingSheet] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  // Live dataset & 3-way merge baseline
  const [dataset, setDataset] = useState<VisionDataset>(EMPTY_DATASET);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const baseDatasetRef = useRef<VisionDataset | null>(null);
  const localDatasetRef = useRef<VisionDataset>(EMPTY_DATASET);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    localDatasetRef.current = dataset;
  }, [dataset]);

  // Sync status & conflicts
  const [sync, setSync] = useState<SyncMetadata>({
    status: 'idle',
    lastSyncedAt: null,
    message: null,
    duplicateIdsResolved: 0,
    newRowsImportedFromSheet: 0,
  });
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [showConflictModal, setShowConflictModal] = useState(false);

  // Settings & Vault lock
  const [settings, setSettings] = useState<AppSettings>(() => getSavedSettings());
  const [vaultPrefs, setVaultPrefs] = useState<VaultPreferences>(() =>
    getVaultPreferences()
  );
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const vp = getVaultPreferences();
    return vp.lockEnabled && Boolean(vp.credentialId || vp.pinHash);
  });

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedYear, setSelectedYear] = useState<number>(settings.defaultYear);
  const [selectedQuarter, setSelectedQuarter] = useState<Quarter>(() =>
    getCurrentQuarterForYear(settings.defaultYear)
  );
  const [quarterAreaFilter, setQuarterAreaFilter] = useState<string>('ALL');

  // Modals & Popovers
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalRecord | null>(null);
  const [goalModalDefaultArea, setGoalModalDefaultArea] = useState<string | undefined>(
    undefined
  );
  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<FocusAreaRecord | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'info') => {
      setToast({ text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.text === text ? null : prev));
      }, 3600);
    },
    []
  );

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsub = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  // Offline status mirror
  useEffect(() => {
    if (!isOnline) {
      setSync((prev) => ({
        ...prev,
        status: 'offline',
        message: 'No internet connection. Changes will sync when online.',
      }));
    } else if (sync.status === 'offline' && spreadsheet) {
      setSync((prev) => ({ ...prev, status: 'idle', message: null }));
    }
  }, [isOnline, spreadsheet, sync.status]);

  // Handle Google Auth expiration gracefully
  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setNeedsAuth(true);
    setAuthNotice('Your Google session expired. Please sign in again to resume live sync.');
  }, []);

  // Load Drive list of sheets created by this app
  const loadExistingSheetsList = useCallback(async () => {
    const token = getAccessToken();
    if (!token) return;
    setIsLoadingSheetsList(true);
    try {
      const files = await findExistingVisionSheets(token);
      setExistingSheets(files);
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      }
    } finally {
      setIsLoadingSheetsList(false);
    }
  }, [handleAuthExpired]);

  // Core two-way sync function (supports BOTH login-free Apps Script bridge AND Google OAuth!)
  const syncWithSheet = useCallback(
    async (
      targetSheetId?: string,
      options?: { overrideDataset?: VisionDataset; silent?: boolean }
    ) => {
      const activeBridge = bridge;
      const sheetId = targetSheetId ?? spreadsheet?.id;
      const token = getAccessToken();
      if (!activeBridge && (!sheetId || !token)) return;
      if (!navigator.onLine) {
        setSync((prev) => ({
          ...prev,
          status: 'offline',
          message: 'Offline — reconnect to sync with Google Sheets.',
        }));
        return;
      }
      if (isSyncingRef.current) return;

      isSyncingRef.current = true;
      if (!options?.silent) {
        setSync((prev) => ({ ...prev, status: 'syncing', message: 'Syncing with Google Sheets…' }));
      }

      try {
        // Explicit override push (e.g. immediately after user-confirmed edit/delete)
        if (options?.overrideDataset) {
          if (activeBridge) {
            const info = await pushViaAppsScript(
              activeBridge.webAppUrl,
              activeBridge.syncKey,
              options.overrideDataset
            );
            saveSheetPointer(info);
            setSpreadsheet(info);
          } else if (sheetId && token) {
            await writeDatasetToSheet(token, sheetId, options.overrideDataset);
          }
          const cleanSnapshot: VisionDataset = {
            goals: options.overrideDataset.goals.filter((g) => !g.deleted),
            areas: options.overrideDataset.areas.filter((a) => !a.deleted),
            reviews: options.overrideDataset.reviews.filter((r) => !r.deleted),
            config: options.overrideDataset.config,
          };
          baseDatasetRef.current = cleanSnapshot;
          setDataset(cleanSnapshot);
          setSync({
            status: conflicts.length > 0 ? 'conflict' : 'synced',
            lastSyncedAt: new Date().toISOString(),
            message: 'Saved to Google Sheets',
            duplicateIdsResolved: 0,
            newRowsImportedFromSheet: 0,
          });
          return;
        }

        // Standard bidirectional pull + 3-way merge + write back if needed
        let pulled;
        if (activeBridge) {
          const bridgeRes = await pullViaAppsScript(
            activeBridge.webAppUrl,
            activeBridge.syncKey
          );
          pulled = bridgeRes;
          saveSheetPointer(bridgeRes.spreadsheet);
          setSpreadsheet(bridgeRes.spreadsheet);
        } else {
          pulled = await pullSheetSnapshot(token!, sheetId!);
        }

        const reconciled = reconcileDatasets(
          baseDatasetRef.current,
          localDatasetRef.current,
          pulled.dataset
        );

        const shouldPush = reconciled.needsPush || pulled.needsWriteBackIds;
        if (shouldPush) {
          if (activeBridge) {
            await pushViaAppsScript(
              activeBridge.webAppUrl,
              activeBridge.syncKey,
              reconciled.merged
            );
          } else {
            await writeDatasetToSheet(token!, sheetId!, reconciled.merged);
          }
        }

        const cleanMerged: VisionDataset = {
          goals: reconciled.merged.goals.filter((g) => !g.deleted),
          areas: reconciled.merged.areas.filter((a) => !a.deleted),
          reviews: reconciled.merged.reviews.filter((r) => !r.deleted),
          config: reconciled.merged.config,
        };

        baseDatasetRef.current = cleanMerged;
        setDataset(cleanMerged);

        if (reconciled.conflicts.length > 0) {
          setConflicts(reconciled.conflicts);
          setSync({
            status: 'conflict',
            lastSyncedAt: new Date().toISOString(),
            message: `${reconciled.conflicts.length} simultaneous edit conflict(s) found.`,
            duplicateIdsResolved: pulled.duplicatesRemoved,
            newRowsImportedFromSheet: reconciled.importedFromRemote,
          });
          showToast('Sync conflict detected — review in Settings or banner.', 'info');
        } else {
          setSync({
            status: 'synced',
            lastSyncedAt: new Date().toISOString(),
            message: 'Synchronized with Google Sheets',
            duplicateIdsResolved: pulled.duplicatesRemoved,
            newRowsImportedFromSheet: reconciled.importedFromRemote,
          });
        }
      } catch (err) {
        if (err instanceof AuthExpiredError && !activeBridge) {
          handleAuthExpired();
        } else {
          const message = err instanceof Error ? err.message : 'Unable to sync with Google Sheets.';
          setSync((prev) => ({
            ...prev,
            status: 'error',
            message,
          }));
          if (!options?.silent) {
            showToast(message, 'error');
          }
        }
      } finally {
        isSyncingRef.current = false;
        setIsInitialLoading(false);
      }
    },
    [bridge, spreadsheet?.id, conflicts.length, handleAuthExpired, showToast]
  );

  // Initial sync once bridge OR Google OAuth session is ready
  useEffect(() => {
    if (bridge) {
      setIsInitialLoading(true);
      void syncWithSheet(spreadsheet?.id);
      return;
    }
    if (needsAuth || isCheckingAuth) return;
    if (spreadsheet) {
      setIsInitialLoading(true);
      void syncWithSheet(spreadsheet.id);
    } else {
      void loadExistingSheetsList();
    }
  }, [bridge?.webAppUrl, needsAuth, isCheckingAuth, spreadsheet?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-sync polling + window focus sync
  useEffect(() => {
    if ((!bridge && needsAuth) || (!bridge && !spreadsheet) || !isOnline || isLocked) return;

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncWithSheet(spreadsheet?.id, { silent: true });
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    let timer: number | undefined;
    if (settings.autoSyncIntervalSec > 0) {
      timer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void syncWithSheet(spreadsheet?.id, { silent: true });
        }
      }, settings.autoSyncIntervalSec * 1000);
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      if (timer) window.clearInterval(timer);
    };
  }, [needsAuth, spreadsheet, isOnline, isLocked, settings.autoSyncIntervalSec, syncWithSheet]);

  // Auto-lock timer when inactivity threshold passes
  useEffect(() => {
    if (
      !vaultPrefs.lockEnabled ||
      (!vaultPrefs.credentialId && !vaultPrefs.pinHash) ||
      vaultPrefs.autoLockMinutes <= 0 ||
      isLocked ||
      needsAuth
    ) {
      return;
    }

    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setIsLocked(true);
      }, vaultPrefs.autoLockMinutes * 60 * 1000);
    };

    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [vaultPrefs, isLocked, needsAuth]);

  // Auth actions
  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setNeedsAuth(false);
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : null;
      setAuthNotice(
        detail && !detail.includes('popup-closed-by-user')
          ? detail
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDataset(EMPTY_DATASET);
    baseDatasetRef.current = null;
    setConflicts([]);
    setSync({
      status: 'idle',
      lastSyncedAt: null,
      message: null,
      duplicateIdsResolved: 0,
      newRowsImportedFromSheet: 0,
    });
  };

  // Sheet setup actions
  const handleCreateSheet = async (title: string, includeDefaultCategories: boolean) => {
    const token = getAccessToken();
    if (!token) return;
    setIsConnectingSheet(true);
    setConnectError(null);
    try {
      const starterAreas = includeDefaultCategories ? buildStarterFocusAreas() : [];
      const created = await createVisionSpreadsheet(token, title, starterAreas, selectedYear);
      saveSheetPointer(created);
      baseDatasetRef.current = null;
      setSpreadsheet(created);
      showToast(`Created "${created.title}" in Google Sheets`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        setConnectError(err instanceof Error ? err.message : 'Failed to create Google Sheet.');
      }
    } finally {
      setIsConnectingSheet(false);
    }
  };

  const handleConnectExisting = async (sheetId: string) => {
    const token = getAccessToken();
    if (!token) return;
    setIsConnectingSheet(true);
    setConnectError(null);
    try {
      const connected = await ensureVisionTabs(token, sheetId);
      saveSheetPointer(connected);
      baseDatasetRef.current = null;
      setSpreadsheet(connected);
      showToast(`Connected to "${connected.title}"`, 'success');
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        setConnectError(
          err instanceof Error
            ? err.message
            : 'Could not access that Google Sheet. Make sure you have edit permissions.'
        );
      }
    } finally {
      setIsConnectingSheet(false);
    }
  };

  const handleConnectBridge = async (cfg: AppsScriptBridgeConfig) => {
    setIsConnectingSheet(true);
    setConnectError(null);
    try {
      const res = await pullViaAppsScript(cfg.webAppUrl, cfg.syncKey);
      saveAppsScriptBridge(cfg);
      saveSheetPointer(res.spreadsheet);
      baseDatasetRef.current = res.dataset;
      setDataset(res.dataset);
      setSpreadsheet(res.spreadsheet);
      setBridge(cfg);
      setSync({
        status: 'synced',
        lastSyncedAt: new Date().toISOString(),
        message: 'Connected via Fingerprint Vault (no login needed)',
        duplicateIdsResolved: res.duplicatesRemoved,
        newRowsImportedFromSheet: res.dataset.goals.length + res.dataset.areas.length,
      });
      showToast(`Connected to "${res.spreadsheet.title}"!`, 'success');
    } catch (err) {
      setConnectError(
        err instanceof Error
          ? err.message
          : 'Could not reach that Web App URL. Make sure it is deployed as "Execute as: Me" and "Access: Anyone".'
      );
    } finally {
      setIsConnectingSheet(false);
    }
  };

  const handleDisconnectSheet = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Switch Google Sheet?',
      description:
        'This disconnects the current spreadsheet from this device. Your spreadsheet and all data remain completely safe in Google Drive.',
      confirmLabel: 'Switch Sheet',
      tone: 'amber',
      onConfirm: () => {
        saveSheetPointer(null);
        saveAppsScriptBridge(null);
        baseDatasetRef.current = null;
        setBridge(null);
        setSpreadsheet(null);
        setDataset(EMPTY_DATASET);
        setConflicts([]);
        setConfirmDialog(null);
        if (useLegacyOAuth) void loadExistingSheetsList();
      },
    });
  };

  // Explicit helper to commit dataset changes straight to Google Sheets
  const commitDatasetChange = async (nextDataset: VisionDataset, successMsg: string) => {
    setConfirmBusy(true);
    try {
      await syncWithSheet(spreadsheet?.id, { overrideDataset: nextDataset });
      showToast(successMsg, 'success');
      setConfirmDialog(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Goal CRUD with explicit confirmation dialogs for updates/deletes
  const handleSaveGoal = (
    data: Omit<GoalRecord, 'id' | 'updatedAt' | 'deleted' | 'version'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    const isEdit = Boolean(existingId);

    const applySave = async () => {
      let nextGoals: GoalRecord[];
      if (existingId) {
        nextGoals = dataset.goals.map((g) => {
          if (g.id !== existingId) {
            return data.isTodayFocus ? { ...g, isTodayFocus: false } : g;
          }
          return {
            ...g,
            ...data,
            updatedAt: now,
            version: (g.version ?? 1) + 1,
          };
        });
      } else {
        const created: GoalRecord = {
          id: createRecordId('goal'),
          ...data,
          updatedAt: now,
          deleted: false,
          version: 1,
        };
        const cleared = data.isTodayFocus
          ? dataset.goals.map((g) => ({ ...g, isTodayFocus: false }))
          : dataset.goals;
        nextGoals = [...cleared, created];
      }

      // Ensure focus area exists in Areas tab if newly typed
      setGoalModalOpen(false);
      setEditingGoal(null);
      await commitDatasetChange(
        { ...dataset, goals: nextGoals },
        isEdit ? 'Goal updated in Google Sheets' : 'Goal added to Google Sheets'
      );
    };

    if (isEdit) {
      setConfirmDialog({
        isOpen: true,
        title: `Update "${data.title}"?`,
        description: `Save your updated progress (${data.progress}%), status (${data.status}), and details directly to your connected Google Sheet?`,
        confirmLabel: 'Save to Sheet',
        tone: 'primary',
        onConfirm: applySave,
      });
    } else {
      void applySave();
    }
  };

  const handleToggleGoalComplete = (goal: GoalRecord) => {
    const willComplete = !(goal.status === 'Completed' || goal.progress >= 100);
    const nextProgress = willComplete ? 100 : goal.progress >= 100 ? 50 : goal.progress;
    const nextStatus = willComplete ? 'Completed' : 'In Progress';

    setConfirmDialog({
      isOpen: true,
      title: willComplete ? 'Mark Goal Complete?' : 'Reopen Goal?',
      description: `Update "${goal.title}" to ${nextStatus} (${nextProgress}%) in your Google Sheet?`,
      confirmLabel: willComplete ? 'Mark Complete' : 'Reopen',
      tone: 'primary',
      onConfirm: async () => {
        const nextGoals = dataset.goals.map((g) =>
          g.id === goal.id
            ? {
                ...g,
                status: nextStatus as GoalRecord['status'],
                progress: nextProgress,
                tasksDone:
                  willComplete && g.tasksTotal > 0 ? g.tasksTotal : g.tasksDone,
                updatedAt: new Date().toISOString(),
                version: (g.version ?? 1) + 1,
              }
            : g
        );
        await commitDatasetChange(
          { ...dataset, goals: nextGoals },
          willComplete ? 'Goal marked complete' : 'Goal reopened'
        );
      },
    });
  };

  const handleDeleteGoal = (goal: GoalRecord) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Goal from Google Sheet?',
      description: `Permanently remove "${goal.title}" from both the app and your connected Google Sheet? This cannot be undone.`,
      confirmLabel: 'Delete Goal',
      tone: 'danger',
      onConfirm: async () => {
        const nextGoals = dataset.goals.filter((g) => g.id !== goal.id);
        setGoalModalOpen(false);
        setEditingGoal(null);
        await commitDatasetChange({ ...dataset, goals: nextGoals }, 'Goal deleted from Sheet');
      },
    });
  };

  const handleCarryForward = (goal: GoalRecord, nextQuarter: Quarter) => {
    const nextYear = goal.quarter === 'Q4' ? goal.year + 1 : goal.year;
    setConfirmDialog({
      isOpen: true,
      title: `Carry Forward to ${nextQuarter} ${nextYear}?`,
      description: `Move "${goal.title}" from ${goal.quarter} ${goal.year} to ${nextQuarter} ${nextYear} and update Google Sheets?`,
      confirmLabel: `Move to ${nextQuarter}`,
      tone: 'amber',
      onConfirm: async () => {
        const nextGoals = dataset.goals.map((g) =>
          g.id === goal.id
            ? {
                ...g,
                year: nextYear,
                quarter: nextQuarter,
                status: g.status === 'At Risk' ? ('Active' as GoalRecord['status']) : g.status,
                updatedAt: new Date().toISOString(),
                version: (g.version ?? 1) + 1,
              }
            : g
        );
        await commitDatasetChange(
          { ...dataset, goals: nextGoals },
          `Moved to ${nextQuarter} ${nextYear}`
        );
      },
    });
  };

  // Focus Area CRUD
  const handleSaveArea = (
    data: Omit<FocusAreaRecord, 'id' | 'updatedAt' | 'deleted'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    const isEdit = Boolean(existingId);

    const applySave = async () => {
      let nextAreas: FocusAreaRecord[];
      let nextGoals = dataset.goals;
      if (existingId) {
        const prevArea = dataset.areas.find((a) => a.id === existingId);
        nextAreas = dataset.areas.map((a) =>
          a.id === existingId ? { ...a, ...data, updatedAt: now } : a
        );
        if (prevArea && prevArea.name !== data.name) {
          nextGoals = dataset.goals.map((g) =>
            g.area === prevArea.name
              ? { ...g, area: data.name, updatedAt: now, version: g.version + 1 }
              : g
          );
        }
      } else {
        nextAreas = [
          ...dataset.areas,
          { id: createRecordId('area'), ...data, updatedAt: now, deleted: false },
        ];
      }
      setAreaModalOpen(false);
      setEditingArea(null);
      await commitDatasetChange(
        { ...dataset, areas: nextAreas, goals: nextGoals },
        isEdit ? 'Focus area updated in Sheet' : 'Focus area added to Sheet'
      );
    };

    if (isEdit) {
      setConfirmDialog({
        isOpen: true,
        title: `Update "${data.name}"?`,
        description:
          'Save changes to this focus area (and update linked goals if renamed) in Google Sheets?',
        confirmLabel: 'Save Area',
        tone: 'primary',
        onConfirm: applySave,
      });
    } else {
      void applySave();
    }
  };

  const handleDeleteArea = (area: FocusAreaRecord) => {
    const linkedCount = dataset.goals.filter((g) => g.area === area.name).length;
    setConfirmDialog({
      isOpen: true,
      title: `Delete Focus Area "${area.name}"?`,
      description:
        linkedCount > 0
          ? `Remove "${area.name}" from the Areas tab in Google Sheets? Its ${linkedCount} linked goal(s) will remain untouched.`
          : `Remove "${area.name}" from your Google Sheet?`,
      confirmLabel: 'Delete Area',
      tone: 'danger',
      onConfirm: async () => {
        const nextAreas = dataset.areas.filter((a) => a.id !== area.id);
        setAreaModalOpen(false);
        setEditingArea(null);
        await commitDatasetChange({ ...dataset, areas: nextAreas }, 'Focus area deleted');
      },
    });
  };

  // Quarter Review CRUD
  const handleSaveReview = (
    data: Omit<QuarterReviewRecord, 'id' | 'updatedAt' | 'deleted'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    setConfirmDialog({
      isOpen: true,
      title: `Save ${data.year} ${data.quarter} Review?`,
      description: 'Write your reflection and rating directly into the Reviews tab of your Google Sheet?',
      confirmLabel: 'Save Review',
      tone: 'primary',
      onConfirm: async () => {
        const nextReviews = existingId
          ? dataset.reviews.map((r) =>
              r.id === existingId ? { ...r, ...data, updatedAt: now } : r
            )
          : [
              ...dataset.reviews,
              { id: createRecordId('rev'), ...data, updatedAt: now, deleted: false },
            ];
        await commitDatasetChange(
          { ...dataset, reviews: nextReviews },
          `${data.quarter} review saved to Sheet`
        );
      },
    });
  };

  // Import user's 2027 Yearly, Q1, and Q2 roadmap cleanly without duplicates
  const handleImportRoadmap = () => {
    const roadmap = buildUserRoadmap2027();
    const existingGoalIds = new Set(dataset.goals.map((g) => g.id));
    const existingGoalTitles = new Set(
      dataset.goals.map((g) => `${g.year}:${g.quarter}:${g.title.trim().toLowerCase()}`)
    );
    const existingAreaIds = new Set(dataset.areas.map((a) => a.id));
    const existingAreaNames = new Set(
      dataset.areas.map((a) => a.name.trim().toLowerCase())
    );

    const areasToAdd = roadmap.areas.filter(
      (a) => !existingAreaIds.has(a.id) && !existingAreaNames.has(a.name.trim().toLowerCase())
    );
    const goalsToAdd = roadmap.goals.filter(
      (g) =>
        !existingGoalIds.has(g.id) &&
        !existingGoalTitles.has(`${g.year}:${g.quarter}:${g.title.trim().toLowerCase()}`)
    );

    if (areasToAdd.length === 0 && goalsToAdd.length === 0) {
      showToast('All 66 goals and 7 categories are already in your Google Sheet!', 'info');
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: `Import ${goalsToAdd.length} Goals to Google Sheets?`,
      description: `Add ${areasToAdd.length} new focus area(s) and ${goalsToAdd.length} new goal(s) across Yearly, Q1, and Q2 directly into "${spreadsheet?.title}". Existing records will be preserved without duplicates.`,
      confirmLabel: `Import ${goalsToAdd.length} Goals`,
      tone: 'primary',
      onConfirm: async () => {
        await commitDatasetChange(
          {
            ...dataset,
            areas: [...dataset.areas, ...areasToAdd],
            goals: [...dataset.goals, ...goalsToAdd],
          },
          `Added ${goalsToAdd.length} goals & ${areasToAdd.length} areas to Google Sheets`
        );
      },
    });
  };

  const handleDeleteReview = (review: QuarterReviewRecord) => {
    setConfirmDialog({
      isOpen: true,
      title: `Delete ${review.year} ${review.quarter} Review?`,
      description: 'Permanently delete this quarterly review from Google Sheets?',
      confirmLabel: 'Delete Review',
      tone: 'danger',
      onConfirm: async () => {
        const nextReviews = dataset.reviews.filter((r) => r.id !== review.id);
        await commitDatasetChange({ ...dataset, reviews: nextReviews }, 'Review deleted');
      },
    });
  };

  // Save Quarterly Target note in Config tab
  const targetConfigKey = `quarterlyTarget_${selectedYear}_${selectedQuarter}`;
  const quarterlyTarget =
    dataset.config.find((c) => c.key === targetConfigKey)?.value ?? '';

  const handleSaveQuarterlyTarget = (value: string) => {
    setConfirmDialog({
      isOpen: true,
      title: `Update ${selectedQuarter} ${selectedYear} Target?`,
      description: `Save "${value || '(empty)'}" to the Config tab of your Google Sheet?`,
      confirmLabel: 'Save Target',
      tone: 'primary',
      onConfirm: async () => {
        const now = new Date().toISOString();
        const exists = dataset.config.some((c) => c.key === targetConfigKey);
        const nextConfig = exists
          ? dataset.config.map((c) =>
              c.key === targetConfigKey ? { ...c, value, updatedAt: now } : c
            )
          : [...dataset.config, { key: targetConfigKey, value, updatedAt: now }];
        await commitDatasetChange(
          { ...dataset, config: nextConfig },
          `${selectedQuarter} target saved`
        );
      },
    });
  };

  // Resolve simultaneous edit conflict
  const handleResolveConflict = (conflictId: string, choice: 'local' | 'remote') => {
    const conflict = conflicts.find((c) => c.id === conflictId);
    if (!conflict) return;
    const chosen = choice === 'local' ? conflict.localRecord : conflict.remoteRecord;

    setConfirmDialog({
      isOpen: true,
      title: `Keep ${choice === 'local' ? 'App' : 'Google Sheet'} Version?`,
      description: `Resolve the conflict for "${conflict.label}" and write the chosen version to Google Sheets?`,
      confirmLabel: 'Apply Resolution',
      tone: 'amber',
      onConfirm: async () => {
        let nextDataset: VisionDataset = { ...dataset };
        if (conflict.entityType === 'goal') {
          nextDataset = {
            ...dataset,
            goals: dataset.goals.map((g) =>
              g.id === chosen.id ? (chosen as GoalRecord) : g
            ),
          };
        } else if (conflict.entityType === 'area') {
          nextDataset = {
            ...dataset,
            areas: dataset.areas.map((a) =>
              a.id === chosen.id ? (chosen as FocusAreaRecord) : a
            ),
          };
        } else {
          nextDataset = {
            ...dataset,
            reviews: dataset.reviews.map((r) =>
              r.id === chosen.id ? (chosen as QuarterReviewRecord) : r
            ),
          };
        }

        const remaining = conflicts.filter((c) => c.id !== conflictId);
        setConflicts(remaining);
        if (remaining.length === 0) setShowConflictModal(false);
        await commitDatasetChange(nextDataset, 'Conflict resolved in Google Sheets');
      },
    });
  };

  // Settings & Vault helpers
  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    setSelectedYear(next.defaultYear);
  };

  const handleUpdateVaultPrefs = (next: VaultPreferences) => {
    setVaultPrefs(next);
    saveVaultPreferences(next);
  };

  // Derived real metrics for Lock Screen & Alerts popover
  const yearGoals = useMemo(
    () => dataset.goals.filter((g) => !g.deleted && g.year === selectedYear),
    [dataset.goals, selectedYear]
  );

  const yearlyProgress =
    yearGoals.length > 0
      ? yearGoals.reduce((sum, g) => sum + g.progress, 0) / yearGoals.length
      : 0;

  const neglectedAreaNames = useMemo(() => {
    const names = Array.from(new Set(yearGoals.map((g) => g.area)));
    return names.filter((name) => {
      const ag = yearGoals.filter((g) => g.area === name);
      const avg = ag.reduce((sum, g) => sum + g.progress, 0) / ag.length;
      return ag.some((g) => g.status === 'At Risk') || avg < 25;
    });
  }, [yearGoals]);

  const todayFocusText = yearGoals.find((g) => g.isTodayFocus)?.title ?? null;

  // Display label for current owner/account
  const activeOwnerLabel = bridge
    ? bridge.ownerName
    : user?.email || 'Arifa Batool';

  const isVaultConnected = Boolean(bridge) || (Boolean(user) && !needsAuth);

  // Loading spinner during initial auth check (only relevant in legacy OAuth mode)
  if (!bridge && useLegacyOAuth && isCheckingAuth) {
    return (
      <div className="vision-backdrop min-h-dvh flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-violet-500/30 border-t-sky-400 animate-spin" />
          <p className="text-xs text-slate-400">Checking secure session…</p>
        </div>
      </div>
    );
  }

  // Primary Default: Fingerprint-Only Vault Setup (NO Google Sign-In required!)
  if (!bridge && !useLegacyOAuth) {
    return (
      <FingerprintSetupView
        existingBridge={bridge}
        vaultPrefs={vaultPrefs}
        isConnecting={isConnectingSheet}
        error={connectError}
        onUpdateVaultPrefs={handleUpdateVaultPrefs}
        onConnectBridge={handleConnectBridge}
        onFallbackGoogleSignIn={() => setUseLegacyOAuth(true)}
      />
    );
  }

  // Optional legacy browser Google Sign-In mode
  if (!bridge && (needsAuth || !user)) {
    return (
      <SignedOutLanding
        onSignIn={() => void handleSignIn()}
        isSigningIn={isSigningIn}
        notice={authNotice}
      />
    );
  }

  // Connect or create Google Sheet (legacy OAuth mode only)
  if (!spreadsheet) {
    return (
      <SheetConnectView
        userEmail={activeOwnerLabel}
        existingSheets={existingSheets}
        isLoadingSheets={isLoadingSheetsList}
        isConnecting={isConnectingSheet}
        error={connectError}
        onCreateNew={handleCreateSheet}
        onConnectExisting={handleConnectExisting}
        onRefreshList={loadExistingSheetsList}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  // Biometric fingerprint lock screen (Screen 1 of reference)
  if (isVaultConnected && isLocked && (vaultPrefs.credentialId || vaultPrefs.pinHash)) {
    return (
      <BiometricLockScreen
        year={selectedYear}
        prefs={vaultPrefs}
        yearlyProgress={yearlyProgress}
        sync={sync}
        neglectedAreaNames={neglectedAreaNames}
        todayFocusText={todayFocusText}
        onUnlock={() => setIsLocked(false)}
        onSignOut={() => {
          if (bridge) {
            handleDisconnectSheet();
          } else {
            void handleSignOut();
          }
        }}
      />
    );
  }

  const openNewGoalModal = (defaultArea?: string) => {
    setEditingGoal(null);
    setGoalModalDefaultArea(defaultArea);
    setGoalModalOpen(true);
  };

  return (
    <div className="vision-backdrop min-h-dvh flex flex-col md:flex-row">
      {/* Desktop Obsidian Left Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-68 shrink-0 flex-col border-r border-slate-800/75 bg-[#090c15]/90 backdrop-blur-xl px-4 py-6 sticky top-0 h-dvh">
        <div className="px-2">
          <h1 className="font-display text-xl font-bold tracking-tight text-white">
            {selectedYear} VISION
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">Personal Goal Vault</p>
        </div>

        <nav className="mt-7 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-violet-500/20 to-sky-500/12 text-white border border-violet-500/40'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-violet-300' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 pt-4 border-t border-slate-800/75">
          {/* Connected Sheet mini status card */}
          <a
            href={spreadsheet.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2.5 hover:bg-emerald-500/14 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {spreadsheet.title}
              </p>
              <p className="text-[11px] text-emerald-300 truncate">
                {sync.status === 'synced' ? 'Synced Live' : 'Open Sheet'}
              </p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          </a>

          <PWAInstallButton fullWidth />

          {(vaultPrefs.credentialId || vaultPrefs.pinHash) && (
            <button
              type="button"
              onClick={() => setIsLocked(true)}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Lock className="h-3.5 w-3.5 text-violet-400" />
              Lock Vault
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        {/* Compact Sticky Top Header (stays well within 15% mobile cap) */}
        <header className="sticky top-0 z-30 border-b border-slate-800/65 bg-[#06080f]/88 backdrop-blur-xl px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap md:hidden">
                  {selectedYear} VISION
                </h1>
                <h2 className="hidden md:block font-display text-xl font-bold text-white whitespace-nowrap capitalize">
                  {activeTab === 'quarters' ? 'Quarterly Planner' : activeTab}
                </h2>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  aria-label="Select year"
                  className="rounded-lg border border-slate-800 bg-slate-900/80 px-2 py-1 text-xs font-medium text-slate-300 focus:border-violet-500 focus:outline-none"
                >
                  {[2026, 2027, 2028, 2029, 2030].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <SyncBadge
                  sync={sync}
                  compact
                  onSyncClick={() =>
                    conflicts.length > 0
                      ? setShowConflictModal(true)
                      : void syncWithSheet(spreadsheet.id)
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void syncWithSheet(spreadsheet.id)}
                disabled={sync.status === 'syncing'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-sky-500/40 hover:text-white transition-colors"
                aria-label="Refresh from Google Sheets"
                title="Sync now"
              >
                <RefreshCw
                  className={`h-4 w-4 ${sync.status === 'syncing' ? 'animate-spin text-sky-400' : ''}`}
                />
              </button>

              {/* Alerts Bell with real neglected areas */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAlertsPopover((p) => !p)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-violet-500/40 hover:text-white transition-colors"
                  aria-label="View alerts"
                >
                  <Bell className="h-4 w-4" />
                  {(neglectedAreaNames.length > 0 || conflicts.length > 0) && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>

                {showAlertsPopover && (
                  <div className="absolute right-0 mt-2 w-72 vision-card p-4 shadow-2xl z-40">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-display text-sm font-semibold text-white">
                        Alerts
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAlertsPopover(false)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {conflicts.length === 0 && neglectedAreaNames.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No alerts right now. Everything is synced and on track.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {conflicts.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowAlertsPopover(false);
                              setShowConflictModal(true);
                            }}
                            className="w-full rounded-lg bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-left text-xs text-amber-200 hover:bg-amber-500/25"
                          >
                            {conflicts.length} sync conflict(s) need review →
                          </button>
                        )}
                        {neglectedAreaNames.map((name) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setShowAlertsPopover(false);
                              setQuarterAreaFilter(name);
                              setActiveTab('quarters');
                            }}
                            className="w-full flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/25 px-3 py-2 text-left text-xs text-red-200 hover:bg-red-500/20"
                          >
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                            <span className="truncate">{name} needs focus</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openNewGoalModal()}
                className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl vision-btn-primary px-4 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                New Goal
              </button>
            </div>
          </div>
        </header>

        {/* Conflict Warning Banner */}
        {conflicts.length > 0 && (
          <div className="px-4 sm:px-6 pt-3">
            <div className="max-w-6xl mx-auto vision-card-amber px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-xs text-amber-200">
                <strong>{conflicts.length} conflict(s)</strong> detected from simultaneous edits in Google Sheets and the app.
              </p>
              <button
                type="button"
                onClick={() => setShowConflictModal(true)}
                className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
              >
                Resolve Now
              </button>
            </div>
          </div>
        )}

        {/* Active View Canvas */}
        <main className="flex-1 px-4 sm:px-6 py-4 sm:py-6">
          <div className="max-w-6xl mx-auto">
            {isInitialLoading ? (
              <div className="space-y-4">
                <div className="h-40 rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="h-44 rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse" />
                  <div className="h-44 rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse" />
                </div>
              </div>
            ) : activeTab === 'dashboard' ? (
              <DashboardView
                year={selectedYear}
                activeQuarter={selectedQuarter}
                goals={dataset.goals}
                areas={dataset.areas}
                quarterlyTarget={quarterlyTarget}
                onSaveQuarterlyTarget={handleSaveQuarterlyTarget}
                onSelectArea={(name) => {
                  setQuarterAreaFilter(name);
                  setActiveTab('quarters');
                }}
                onAddGoal={openNewGoalModal}
                onOpenQuarters={(q) => {
                  setSelectedQuarter(q);
                  setActiveTab('quarters');
                }}
                onImportRoadmap={handleImportRoadmap}
              />
            ) : activeTab === 'areas' ? (
              <AreasView
                year={selectedYear}
                areas={dataset.areas}
                goals={dataset.goals}
                onAddArea={() => {
                  setEditingArea(null);
                  setAreaModalOpen(true);
                }}
                onEditArea={(area) => {
                  setEditingArea(area);
                  setAreaModalOpen(true);
                }}
                onDeleteArea={handleDeleteArea}
                onAddGoalInArea={(name) => openNewGoalModal(name)}
                onViewAreaGoals={(name) => {
                  setQuarterAreaFilter(name);
                  setActiveTab('quarters');
                }}
              />
            ) : activeTab === 'quarters' ? (
              <QuartersView
                year={selectedYear}
                selectedQuarter={selectedQuarter}
                areaFilter={quarterAreaFilter}
                goals={dataset.goals}
                areas={dataset.areas}
                onQuarterChange={setSelectedQuarter}
                onAreaFilterChange={setQuarterAreaFilter}
                onAddGoal={openNewGoalModal}
                onEditGoal={(goal) => {
                  setEditingGoal(goal);
                  setGoalModalOpen(true);
                }}
                onToggleComplete={handleToggleGoalComplete}
                onDeleteGoal={handleDeleteGoal}
                onCarryForward={handleCarryForward}
              />
            ) : activeTab === 'reviews' ? (
              <ReviewsView
                year={selectedYear}
                selectedQuarter={selectedQuarter}
                goals={dataset.goals}
                reviews={dataset.reviews}
                onQuarterChange={setSelectedQuarter}
                onSaveReview={handleSaveReview}
                onDeleteReview={handleDeleteReview}
              />
            ) : (
              <SettingsView
                userEmail={activeOwnerLabel}
                spreadsheet={spreadsheet}
                sync={sync}
                conflicts={conflicts}
                settings={settings}
                vaultPrefs={vaultPrefs}
                onSyncNow={() => void syncWithSheet(spreadsheet.id)}
                onImportRoadmap={handleImportRoadmap}
                onOpenConflicts={() => setShowConflictModal(true)}
                onDisconnectSheet={handleDisconnectSheet}
                onUpdateSettings={handleUpdateSettings}
                onUpdateVaultPrefs={handleUpdateVaultPrefs}
                onLockNow={() => setIsLocked(true)}
                onSignOut={() => void handleSignOut()}
              />
            )}
          </div>
        </main>
      </div>

      {/* Signature Floating + Button on Mobile (matches Screen 3 bottom-right FAB) */}
      <button
        type="button"
        onClick={() => openNewGoalModal(quarterAreaFilter !== 'ALL' ? quarterAreaFilter : undefined)}
        aria-label="Create new goal"
        className="sm:hidden fixed right-4 bottom-20 z-30 flex h-14 w-14 items-center justify-center rounded-full vision-btn-primary active:scale-95 transition-transform"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </button>

      {/* Fixed Mobile Bottom Navigation Bar (5 evenly distributed tabs) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800/80 bg-[#080b13]/95 backdrop-blur-xl pb-safe"
        aria-label="Primary navigation"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-violet-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/95 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          Offline — reconnect to sync with Google Sheets
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-18 right-4 z-50 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-md transition-all ${
            toast.tone === 'success'
              ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
              : toast.tone === 'error'
                ? 'border-red-500/40 bg-red-950/90 text-red-200'
                : 'border-violet-500/40 bg-slate-900/95 text-violet-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modals */}
      <GoalModal
        isOpen={goalModalOpen}
        editingGoal={editingGoal}
        areas={dataset.areas.filter((a) => !a.deleted)}
        defaultYear={selectedYear}
        defaultQuarter={selectedQuarter}
        defaultArea={goalModalDefaultArea}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
        onDelete={handleDeleteGoal}
      />

      <AreaModal
        isOpen={areaModalOpen}
        editingArea={editingArea}
        onClose={() => {
          setAreaModalOpen(false);
          setEditingArea(null);
        }}
        onSave={handleSaveArea}
        onDelete={handleDeleteArea}
      />

      <ConflictModal
        conflicts={showConflictModal ? conflicts : []}
        onClose={() => setShowConflictModal(false)}
        onResolve={handleResolveConflict}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        busy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmDialog(null);
        }}
      />
    </div>
  );
}
