import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Archive,
  Cloud,
  CloudOff,
  FileDown,
  Globe,
  Loader2,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
  UploadCloud,
} from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type CalcCategory,
  type CalculationEntry,
  type GraphFunctionItem,
  type LanguageCode,
  type UserPreferences,
  type WorkspaceTab,
} from './types';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n';
import {
  auth,
  makeSafeDocId,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  addCalculationToCloud,
  addGraphToCloud,
  deleteCalculationFromCloud,
  deleteGraphFromCloud,
  ensureUserDoc,
  saveUserPreferences,
  subscribeCalculations,
  subscribeGraphs,
  updateCalculationInCloud,
  updateGraphInCloud,
} from './lib/cloudStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ScientificCalculator } from './components/ScientificCalculator';
import { GraphStudio } from './components/GraphStudio';
import { HistoryPanel } from './components/HistoryPanel';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { PdfExportModal } from './components/PdfExportModal';

const STORAGE_KEYS = {
  prefs: 'calculab_prefs_v1',
  calcs: 'calculab_calcs_v1',
  graphs: 'calculab_graphs_v1',
};

const CURVE_PALETTE = ['#2563eb', '#0891b2', '#059669', '#d97706', '#e11d48', '#7c3aed'];

const INITIAL_GRAPHS: GraphFunctionItem[] = [
  {
    id: 'graph_default_1',
    label: 'f(x)',
    expression: 'sin(x) * cos(x/2)',
    color: '#2563eb',
    visible: true,
    showDerivative: false,
    createdAtMs: Date.now(),
  },
  {
    id: 'graph_default_2',
    label: 'g(x)',
    expression: '0.15 * x^3 - 0.8 * x',
    color: '#0891b2',
    visible: true,
    showDerivative: false,
    createdAtMs: Date.now() + 1,
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isRunningInNativeApk(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
}

function CalcuLabWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calculator');
  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...readLocal<Partial<UserPreferences>>(STORAGE_KEYS.prefs, {}),
  }));

  const [expression, setExpression] = useState<string>('');

  // Local state (used offline/signed out, synced with Firestore when signed in)
  const [localCalcs, setLocalCalcs] = useState<CalculationEntry[]>(() =>
    readLocal<CalculationEntry[]>(STORAGE_KEYS.calcs, [])
  );
  const [localGraphs, setLocalGraphs] = useState<GraphFunctionItem[]>(() =>
    readLocal<GraphFunctionItem[]>(STORAGE_KEYS.graphs, INITIAL_GRAPHS)
  );

  // Cloud state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudCalcs, setCloudCalcs] = useState<CalculationEntry[]>([]);
  const [cloudGraphs, setCloudGraphs] = useState<GraphFunctionItem[]>([]);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [authError, setAuthError] = useState('');

  // Overlays
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const isNativeApk = useMemo(() => isRunningInNativeApk(), []);

  const prefSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefsRef = useRef(preferences);
  prefsRef.current = preferences;

  const t = TRANSLATIONS[preferences.language] ?? TRANSLATIONS.vi;

  // Resolve effective dark mode
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark =
    preferences.theme === 'dark' ||
    (preferences.theme === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', preferences.accent);
    root.setAttribute('lang', preferences.language);
  }, [isDark, preferences.accent, preferences.language]);

  // Persist local copies
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(preferences));
    } catch {
      // ignore storage quota errors
    }
  }, [preferences]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.calcs, JSON.stringify(localCalcs.slice(0, 100)));
    } catch {
      // ignore
    }
  }, [localCalcs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.graphs, JSON.stringify(localGraphs.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [localGraphs]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudReady(false);
        setCloudCalcs([]);
        setCloudGraphs([]);
      }
    });
    return unsub;
  }, []);

  // Initialize parent user document and subscribe to Firestore collections
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    let unsubCalcs: (() => void) | undefined;
    let unsubGraphs: (() => void) | undefined;

    (async () => {
      try {
        const syncedPrefs = await ensureUserDoc(uid, prefsRef.current);
        if (!active) return;
        setPreferences(syncedPrefs);
        setCloudReady(true);

        unsubCalcs = subscribeCalculations(uid, (items) => {
          if (active) setCloudCalcs(items);
        });
        unsubGraphs = subscribeGraphs(uid, (items) => {
          if (active) setCloudGraphs(items);
        });
      } catch (err) {
        console.error('Cloud init failed:', err);
      }
    })();

    return () => {
      active = false;
      unsubCalcs?.();
      unsubGraphs?.();
    };
  }, [authReady, uid]);

  const calculations = useMemo(
    () => (uid && cloudReady ? cloudCalcs : localCalcs),
    [uid, cloudReady, cloudCalcs, localCalcs]
  );

  const graphs = useMemo(() => {
    if (uid && cloudReady) {
      return cloudGraphs.length > 0 ? cloudGraphs : localGraphs;
    }
    return localGraphs;
  }, [uid, cloudReady, cloudGraphs, localGraphs]);

  const hasUnsyncedLocal = Boolean(
    uid && cloudReady && localCalcs.some((c) => !c.synced)
  );

  // Debounced preference update
  const handleUpdatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        if (uid && cloudReady) {
          if (prefSaveTimer.current) clearTimeout(prefSaveTimer.current);
          prefSaveTimer.current = setTimeout(() => {
            saveUserPreferences(uid, next).catch((err) =>
              console.error('Failed to sync preferences:', err)
            );
          }, 1100);
        }
        return next;
      });
    },
    [uid, cloudReady]
  );

  // Calculation mutations
  const handleCommitCalculation = useCallback(
    (expr: string, result: string, category: CalcCategory) => {
      const id = makeSafeDocId('calc');
      const newEntry: CalculationEntry = {
        id,
        expression: expr,
        result,
        category,
        angleUnit: preferences.angleUnit,
        note: '',
        pinned: false,
        createdAtMs: Date.now(),
        synced: Boolean(uid && cloudReady),
      };

      if (uid && cloudReady) {
        addCalculationToCloud(uid, newEntry).catch((err) =>
          console.error('Cloud save calculation failed:', err)
        );
      } else {
        setLocalCalcs((prev) => [newEntry, ...prev].slice(0, 100));
      }
    },
    [preferences.angleUnit, uid, cloudReady]
  );

  const handleTogglePinCalc = useCallback(
    (id: string, pinned: boolean) => {
      if (uid && cloudReady) {
        updateCalculationInCloud(uid, id, { pinned }).catch((err) => console.error(err));
      } else {
        setLocalCalcs((prev) => prev.map((c) => (c.id === id ? { ...c, pinned } : c)));
      }
    },
    [uid, cloudReady]
  );

  const handleUpdateNoteCalc = useCallback(
    (id: string, note: string) => {
      if (uid && cloudReady) {
        updateCalculationInCloud(uid, id, { note }).catch((err) => console.error(err));
      } else {
        setLocalCalcs((prev) => prev.map((c) => (c.id === id ? { ...c, note } : c)));
      }
    },
    [uid, cloudReady]
  );

  const handleDeleteCalc = useCallback(
    (id: string) => {
      if (uid && cloudReady) {
        deleteCalculationFromCloud(uid, id).catch((err) => console.error(err));
      } else {
        setLocalCalcs((prev) => prev.filter((c) => c.id !== id));
      }
    },
    [uid, cloudReady]
  );

  const handleClearAllCalcs = useCallback(() => {
    if (uid && cloudReady) {
      cloudCalcs.forEach((c) => {
        deleteCalculationFromCloud(uid, c.id).catch((err) => console.error(err));
      });
    } else {
      setLocalCalcs([]);
    }
  }, [uid, cloudReady, cloudCalcs]);

  // Graph mutations
  const handleAddGraph = useCallback(
    (expr: string) => {
      const fnNames = ['f', 'g', 'h', 'p', 'q', 'r', 's', 'u', 'v'];
      const nextIndex = graphs.length;
      const label = `${fnNames[nextIndex % fnNames.length]}${nextIndex >= fnNames.length ? nextIndex : ''}(x)`;
      const color = CURVE_PALETTE[nextIndex % CURVE_PALETTE.length];
      const id = makeSafeDocId('graph');
      const item: GraphFunctionItem = {
        id,
        label,
        expression: expr,
        color,
        visible: true,
        showDerivative: false,
        createdAtMs: Date.now(),
        synced: Boolean(uid && cloudReady),
      };

      if (uid && cloudReady) {
        addGraphToCloud(uid, item).catch((err) => console.error(err));
      } else {
        setLocalGraphs((prev) => [...prev, item].slice(0, 20));
      }
    },
    [graphs.length, uid, cloudReady]
  );

  const handleUpdateGraph = useCallback(
    (
      id: string,
      patch: Partial<Pick<GraphFunctionItem, 'label' | 'expression' | 'color' | 'visible' | 'showDerivative'>>
    ) => {
      if (uid && cloudReady && cloudGraphs.some((g) => g.id === id)) {
        updateGraphInCloud(uid, id, patch).catch((err) => console.error(err));
      } else {
        setLocalGraphs((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
      }
    },
    [uid, cloudReady, cloudGraphs]
  );

  const handleDeleteGraph = useCallback(
    (id: string) => {
      if (uid && cloudReady && cloudGraphs.some((g) => g.id === id)) {
        deleteGraphFromCloud(uid, id).catch((err) => console.error(err));
      } else {
        setLocalGraphs((prev) => prev.filter((g) => g.id !== id));
      }
    },
    [uid, cloudReady, cloudGraphs]
  );

  // Push local unsynced items to Firestore on demand
  const handleSyncLocalToCloud = async () => {
    if (!uid || !cloudReady || syncingLocal) return;
    setSyncingLocal(true);
    try {
      const unsyncedCalcs = localCalcs.filter((c) => !c.synced).slice(0, 30);
      for (const item of unsyncedCalcs) {
        await addCalculationToCloud(uid, item);
      }
      if (cloudGraphs.length === 0) {
        for (const g of localGraphs.slice(0, 10)) {
          await addGraphToCloud(uid, g);
        }
      }
      setLocalCalcs((prev) => prev.map((c) => ({ ...c, synced: true })));
    } catch (err) {
      console.error('Sync local to cloud failed:', err);
    } finally {
      setSyncingLocal(false);
    }
  };

  const handleSendToGraph = (expr: string) => {
    const cleaned = expr.trim() || 'sin(x)';
    handleAddGraph(cleaned);
    setActiveTab('graph');
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    try {
      const resp = await fetch('/api/export-zip');
      if (!resp.ok) throw new Error('ZIP export failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'calculab-apk-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      console.error('Download ZIP error:', err);
    } finally {
      setDownloadingZip(false);
    }
  };

  const navItems: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'calculator', label: t.nav.calculator },
    { id: 'graph', label: t.nav.graph },
    { id: 'history', label: t.nav.history },
  ];

  const languages: LanguageCode[] = ['vi', 'en', 'ja', 'fr', 'es'];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0E1422]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {t.appName}
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
                {activeTab === item.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 accent-bg" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action (Cloud Auth) */}
          <div className="relative shrink-0">
            {user ? (
              <div>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 accent-text" />
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.displayName || user.email}
                  </span>
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 space-y-2.5 z-40">
                    <div className="space-y-0.5 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {user.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        signOutUser();
                      }}
                      className="w-full inline-flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {t.auth.signOut}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleAuth}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg accent-bg transition-colors whitespace-nowrap shrink-0"
              >
                <Cloud className="w-3.5 h-3.5" />
                {t.auth.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Utility Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#0B101C]/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Sync Metadata */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              {user && cloudReady ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {t.auth.cloudSynced}
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                  {t.auth.localOnly}
                </>
              )}
            </span>

            {hasUnsyncedLocal && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  disabled={syncingLocal}
                  onClick={handleSyncLocalToCloud}
                  className="inline-flex items-center gap-1 font-medium accent-text hover:underline whitespace-nowrap"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  {syncingLocal ? t.auth.syncing : t.auth.syncNow}
                </button>
              </>
            )}

            {authError && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-rose-600 dark:text-rose-400">{authError}</span>
              </>
            )}
          </div>

          {/* Utility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label={t.toolbar.language}
                value={preferences.language}
                onChange={(e) =>
                  handleUpdatePreferences({ language: e.target.value as LanguageCode })
                }
                className="bg-transparent text-slate-700 dark:text-slate-200 font-medium focus:outline-none cursor-pointer"
              >
                {languages.map((code) => (
                  <option key={code} value={code} className="bg-white dark:bg-slate-900">
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            {/* Light / Dark Quick Toggle */}
            <button
              type="button"
              onClick={() =>
                handleUpdatePreferences({ theme: isDark ? 'light' : 'dark' })
              }
              title={isDark ? t.toolbar.lightMode : t.toolbar.darkMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {isDark ? t.toolbar.lightMode : t.toolbar.darkMode}
              </span>
            </button>

            {/* Customize UI */}
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t.toolbar.customize}
            </button>

            {/* Export PDF */}
            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5 accent-text" />
              {t.toolbar.exportPdf}
            </button>

            {/* Download Full Source ZIP for APK (auto-hidden inside native Android APK) */}
            {!isNativeApk && (
              <button
                type="button"
                disabled={downloadingZip}
                onClick={handleDownloadZip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {downloadingZip ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin accent-text" />
                ) : (
                  <Archive className="w-3.5 h-3.5 accent-text" />
                )}
                {t.toolbar.downloadZip}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'calculator' && (
          <div
            className={
              preferences.layoutMode === 'focus'
                ? 'max-w-2xl mx-auto'
                : preferences.layoutMode === 'studio'
                  ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
                  : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
            }
          >
            <div
              className={
                preferences.layoutMode === 'focus'
                  ? ''
                  : preferences.layoutMode === 'studio'
                    ? 'xl:col-span-5'
                    : 'lg:col-span-7'
              }
            >
              <ScientificCalculator
                expression={expression}
                onExpressionChange={setExpression}
                preferences={preferences}
                onUpdatePreferences={handleUpdatePreferences}
                onCommitCalculation={handleCommitCalculation}
                onSendToGraph={handleSendToGraph}
                t={t}
              />
            </div>

            {preferences.layoutMode === 'studio' && (
              <div className="xl:col-span-4">
                <GraphStudio
                  functions={graphs}
                  onAddFunction={handleAddGraph}
                  onUpdateFunction={handleUpdateGraph}
                  onDeleteFunction={handleDeleteGraph}
                  angleUnit={preferences.angleUnit}
                  isDark={isDark}
                  t={t}
                  compact
                />
              </div>
            )}

            {preferences.layoutMode !== 'focus' && (
              <div
                className={
                  preferences.layoutMode === 'studio'
                    ? 'xl:col-span-3'
                    : 'lg:col-span-5'
                }
              >
                <HistoryPanel
                  calculations={calculations}
                  onLoadExpression={(expr) => setExpression(expr)}
                  onPlotExpression={handleSendToGraph}
                  onTogglePinCalc={handleTogglePinCalc}
                  onUpdateNoteCalc={handleUpdateNoteCalc}
                  onDeleteCalc={handleDeleteCalc}
                  onClearAllCalcs={handleClearAllCalcs}
                  t={t}
                  compact
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'graph' && (
          <GraphStudio
            functions={graphs}
            onAddFunction={handleAddGraph}
            onUpdateFunction={handleUpdateGraph}
            onDeleteFunction={handleDeleteGraph}
            angleUnit={preferences.angleUnit}
            isDark={isDark}
            t={t}
          />
        )}

        {activeTab === 'history' && (
          <div className="max-w-4xl mx-auto">
            <HistoryPanel
              calculations={calculations}
              onLoadExpression={(expr) => {
                setExpression(expr);
                setActiveTab('calculator');
              }}
              onPlotExpression={handleSendToGraph}
              onTogglePinCalc={handleTogglePinCalc}
              onUpdateNoteCalc={handleUpdateNoteCalc}
              onDeleteCalc={handleDeleteCalc}
              onClearAllCalcs={handleClearAllCalcs}
              t={t}
            />
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 px-6 text-center text-xs text-slate-500 dark:text-slate-500">
        {t.appName}
        <span aria-hidden="true"> · </span>
        {!user ? t.auth.signInPrompt : t.auth.cloudSynced}
      </footer>

      {/* Customization Slide-over */}
      <CustomizeDrawer
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        preferences={preferences}
        onUpdate={handleUpdatePreferences}
        t={t}
      />

      {/* PDF Report Export Modal */}
      <PdfExportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        calculations={calculations}
        graphs={graphs}
        angleUnit={preferences.angleUnit}
        t={t}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CalcuLabWorkspace />
    </ErrorBoundary>
  );
}
