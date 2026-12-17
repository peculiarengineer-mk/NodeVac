import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  FolderOpen,
  FolderPlus,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  cleanProjects,
  getDefaultRoots,
  getRuntimeMode,
  pickDirectory,
  revealInFinder,
  scanProjects,
} from '../../services/tauriBridge';
import {
  formatBytes,
  formatDisplayPath,
  type FilterTab,
  type OneClickSettings,
  type ProjectItem,
} from '../../types/nodevac';
import { CommandPalette } from './CommandPalette';
import { InspectorDrawer } from './InspectorDrawer';
import { PermanentDeleteModal } from './PermanentDeleteModal';
import { ProjectRow } from './ProjectRow';
import { SettingsDrawer } from './SettingsDrawer';
import { StorageBar } from './StorageBar';

const SETTINGS_STORAGE_KEY = 'nodevac.oneclick.settings.v1';
const LARGE_THRESHOLD_BYTES = 500 * 1024 * 1024;
const TOAST_DURATION_MS = 9000;

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'warning' | 'error';
}

function loadSettings(): OneClickSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OneClickSettings>;
      return {
        staleDays: typeof parsed.staleDays === 'number' && parsed.staleDays > 0 ? parsed.staleDays : 30,
        autoScanOnLaunch: typeof parsed.autoScanOnLaunch === 'boolean' ? parsed.autoScanOnLaunch : true,
        savedRoots: Array.isArray(parsed.savedRoots) ? parsed.savedRoots.filter((r): r is string => typeof r === 'string') : [],
        lastRootPath: typeof parsed.lastRootPath === 'string' ? parsed.lastRootPath : null,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    staleDays: 30,
    autoScanOnLaunch: true,
    savedRoots: [],
    lastRootPath: null,
  };
}

function saveSettings(settings: OneClickSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export const OneClickApp: React.FC = () => {
  const { theme, actualTheme, setTheme, toggleTheme } = useTheme();
  const isDark = actualTheme === 'dark';
  const runtimeMode = useMemo(() => getRuntimeMode(), []);

  const [settings, setSettings] = useState<OneClickSettings>(() => loadSettings());
  const [currentRoot, setCurrentRoot] = useState<string>('');
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [scanDurationMs, setScanDurationMs] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [rootMenuOpen, setRootMenuOpen] = useState(false);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [permModalOpen, setPermModalOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastPausedRef = useRef(false);
  const toastRemainingRef = useRef(TOAST_DURATION_MS);
  const toastLastTickRef = useRef<number>(0);

  const rootMenuRef = useRef<HTMLDivElement>(null);
  const splitMenuRef = useRef<HTMLDivElement>(null);
  const scanRequestIdRef = useRef(0);

  const updateSettings = useCallback((updater: (prev: OneClickSettings) => OneClickSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      saveSettings(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    toastRemainingRef.current = TOAST_DURATION_MS;
    toastLastTickRef.current = Date.now();
    toastPausedRef.current = false;
    setToast({ id: Date.now(), message, tone });
  }, []);

  // Toast 9-second auto-dismiss with hover/focus pause
  useEffect(() => {
    if (!toast) return;
    toastLastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      if (toastPausedRef.current) {
        toastLastTickRef.current = Date.now();
        return;
      }
      const now = Date.now();
      const elapsed = now - toastLastTickRef.current;
      toastLastTickRef.current = now;
      toastRemainingRef.current -= elapsed;
      if (toastRemainingRef.current <= 0) {
        setToast(null);
      }
    }, 150);

    return () => window.clearInterval(interval);
  }, [toast]);

  // Close dropdown menus on outside click
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (rootMenuOpen && rootMenuRef.current && !rootMenuRef.current.contains(e.target as Node)) {
        setRootMenuOpen(false);
      }
      if (splitMenuOpen && splitMenuRef.current && !splitMenuRef.current.contains(e.target as Node)) {
        setSplitMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleMouseDown);
    return () => window.removeEventListener('mousedown', handleMouseDown);
  }, [rootMenuOpen, splitMenuOpen]);

  const computeAutoSelectedIds = useCallback((items: ProjectItem[], staleDays: number) => {
    const next = new Set<string>();
    for (const item of items) {
      if (item.ageDays >= staleDays && item.hasLockfile) {
        next.add(item.id);
      }
    }
    return next;
  }, []);

  const runScan = useCallback(
    async (targetRoot: string, staleDaysOverride?: number) => {
      if (!targetRoot) return;
      const reqId = ++scanRequestIdRef.current;
      setIsScanning(true);
      setScanError(null);
      setCurrentRoot(targetRoot);

      try {
        const summary = await scanProjects(targetRoot);
        if (reqId !== scanRequestIdRef.current) return;

        const sorted = [...summary.projects].sort((a, b) => b.sizeBytes - a.sizeBytes);
        setProjects(sorted);
        setScanDurationMs(summary.scanDurationMs);
        const threshold = staleDaysOverride ?? settings.staleDays;
        setSelectedIds(computeAutoSelectedIds(sorted, threshold));
        setInspectedProject((curr) =>
          curr ? sorted.find((p) => p.id === curr.id) ?? null : null
        );
      } catch (err) {
        if (reqId !== scanRequestIdRef.current) return;
        const msg = err instanceof Error ? err.message : String(err);
        setScanError(msg || 'Failed to scan directory');
      } finally {
        if (reqId === scanRequestIdRef.current) {
          setIsScanning(false);
        }
      }
    },
    [computeAutoSelectedIds, settings.staleDays]
  );

  // Zero-click launch flow: load default roots -> pick saved or first -> auto-scan immediately
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const defaults = await getDefaultRoots();
        if (cancelled) return;

        const mergedRoots = Array.from(new Set([...settings.savedRoots, ...defaults])).filter(Boolean);
        const initialRoot =
          (settings.lastRootPath && mergedRoots.includes(settings.lastRootPath)
            ? settings.lastRootPath
            : mergedRoots[0]) || '';

        updateSettings((prev) => ({
          ...prev,
          savedRoots: mergedRoots,
          lastRootPath: initialRoot || prev.lastRootPath,
        }));

        if (initialRoot) {
          setCurrentRoot(initialRoot);
          if (settings.autoScanOnLaunch) {
            await runScan(initialRoot, settings.staleDays);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setScanError(err instanceof Error ? err.message : 'Unable to load default folders');
        }
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectRoot = useCallback(
    (root: string) => {
      setRootMenuOpen(false);
      updateSettings((prev) => ({
        ...prev,
        lastRootPath: root,
        savedRoots: Array.from(new Set([root, ...prev.savedRoots])),
      }));
      void runScan(root);
    },
    [runScan, updateSettings]
  );

  const handleChooseFolder = useCallback(async () => {
    setRootMenuOpen(false);
    try {
      const picked = await pickDirectory();
      if (picked) {
        handleSelectRoot(picked);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not open folder picker', 'error');
    }
  }, [handleSelectRoot, showToast]);

  const handleRemoveRoot = useCallback(
    (rootToRemove: string) => {
      updateSettings((prev) => {
        const remaining = prev.savedRoots.filter((r) => r !== rootToRemove);
        return {
          ...prev,
          savedRoots: remaining,
          lastRootPath: prev.lastRootPath === rootToRemove ? remaining[0] ?? null : prev.lastRootPath,
        };
      });
    },
    [updateSettings]
  );

  const handleChangeStaleDays = useCallback(
    (days: number) => {
      updateSettings((prev) => ({ ...prev, staleDays: days }));
      setSelectedIds(computeAutoSelectedIds(projects, days));
    },
    [computeAutoSelectedIds, projects, updateSettings]
  );

  const handleToggleProject = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSelectStale = useCallback(() => {
    setSelectedIds(computeAutoSelectedIds(projects, settings.staleDays));
  }, [computeAutoSelectedIds, projects, settings.staleDays]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleReveal = useCallback(
    async (project: ProjectItem) => {
      try {
        await revealInFinder(project.projectPath);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to reveal folder', 'error');
      }
    },
    [showToast]
  );

  // Derived collections
  const totalSizeBytes = useMemo(
    () => projects.reduce((sum, p) => sum + p.sizeBytes, 0),
    [projects]
  );

  const maxSizeBytes = useMemo(
    () => projects.reduce((max, p) => Math.max(max, p.sizeBytes), 0),
    [projects]
  );

  const staleProjects = useMemo(
    () => projects.filter((p) => p.ageDays >= settings.staleDays),
    [projects, settings.staleDays]
  );

  const staleAutoSelectedStats = useMemo(() => {
    const autoItems = projects.filter((p) => p.ageDays >= settings.staleDays && p.hasLockfile);
    return {
      count: autoItems.length,
      bytes: autoItems.reduce((sum, p) => sum + p.sizeBytes, 0),
    };
  }, [projects, settings.staleDays]);

  const largeProjects = useMemo(
    () => projects.filter((p) => p.sizeBytes >= LARGE_THRESHOLD_BYTES),
    [projects]
  );

  const visibleProjects = useMemo(() => {
    if (activeFilter === 'stale') return staleProjects;
    if (activeFilter === 'large') return largeProjects;
    return projects;
  }, [activeFilter, projects, staleProjects, largeProjects]);

  const selectedProjects = useMemo(
    () => projects.filter((p) => selectedIds.has(p.id)),
    [projects, selectedIds]
  );

  const selectedBytes = useMemo(
    () => selectedProjects.reduce((sum, p) => sum + p.sizeBytes, 0),
    [selectedProjects]
  );

  const allVisibleSelected =
    visibleProjects.length > 0 && visibleProjects.every((p) => selectedIds.has(p.id));

  const handleToggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of visibleProjects) {
          next.delete(item.id);
        }
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const item of visibleProjects) {
          next.add(item.id);
        }
        return next;
      });
    }
  };

  // One-click clean (Trash by default, no confirmation modal) OR permanent delete
  const executeClean = useCallback(
    async (permanent: boolean) => {
      if (selectedProjects.length === 0 || isCleaning) return;
      setSplitMenuOpen(false);
      setIsCleaning(true);

      const targetPaths = selectedProjects.map((p) => p.nodeModulesPath);
      try {
        const result = await cleanProjects(targetPaths, permanent);
        const succeededPaths = new Set(
          result.results.filter((r) => r.success).map((r) => r.path)
        );

        setProjects((prev) => prev.filter((p) => !succeededPaths.has(p.nodeModulesPath)));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const proj of selectedProjects) {
            if (succeededPaths.has(proj.nodeModulesPath)) {
              next.delete(proj.id);
            }
          }
          return next;
        });
        setInspectedProject((curr) =>
          curr && succeededPaths.has(curr.nodeModulesPath) ? null : curr
        );

        const freedLabel = formatBytes(result.totalFreedBytes);
        const folderWord = result.successCount === 1 ? 'folder' : 'folders';

        if (result.failedCount === 0) {
          showToast(
            permanent
              ? `Permanently deleted ${result.successCount} ${folderWord} (${freedLabel})`
              : `Moved ${result.successCount} ${folderWord} (${freedLabel}) to Trash — Recoverable from OS Trash`,
            'success'
          );
        } else if (result.successCount > 0) {
          showToast(
            `${permanent ? 'Deleted' : 'Moved'} ${result.successCount} ${folderWord} (${freedLabel}); ${result.failedCount} failed`,
            'warning'
          );
        } else {
          const firstErr = result.results.find((r) => r.error)?.error;
          showToast(firstErr ? `Clean failed: ${firstErr}` : 'Failed to clean selected folders', 'error');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Clean operation failed', 'error');
      } finally {
        setIsCleaning(false);
        if (permanent) {
          setPermModalOpen(false);
        }
      }
    },
    [isCleaning, selectedProjects, showToast]
  );

  // Global keyboard shortcuts (⌘K, ⌘R, ⌘,, ⌘↵)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (key === 'r') {
        e.preventDefault();
        if (currentRoot && !isScanning) {
          void runScan(currentRoot);
        }
      } else if (key === ',') {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      } else if (e.key === 'Enter') {
        if (!permModalOpen && !paletteOpen && !settingsOpen && selectedProjects.length > 0 && !isCleaning) {
          e.preventDefault();
          void executeClean(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentRoot,
    isScanning,
    runScan,
    permModalOpen,
    paletteOpen,
    settingsOpen,
    selectedProjects.length,
    isCleaning,
    executeClean,
  ]);

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isDark ? 'bg-[#0F1115] text-slate-100' : 'bg-[#F8FAFC] text-[#0F172A]'
      }`}
    >
      {/* Slim Top Toolbar (50px) */}
      <header
        className={`sticky top-0 z-20 h-[50px] border-b backdrop-blur-md transition-colors ${
          isDark
            ? 'bg-[#0F1115]/92 border-[#242935]'
            : 'bg-[#FFFFFF]/92 border-[#E2E8F0]'
        }`}
      >
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-4">
          {/* Left: Logo + Root Folder Dropdown */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669] text-white shadow-sm">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="hidden sm:inline text-sm font-semibold tracking-tight">NodeVac</span>
            </div>

            <span className={`hidden sm:inline text-xs ${isDark ? 'text-slate-700' : 'text-slate-300'}`} aria-hidden="true">
              /
            </span>

            {/* Root folder dropdown */}
            <div className="relative" ref={rootMenuRef}>
              <button
                type="button"
                onClick={() => setRootMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={rootMenuOpen}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium max-w-[200px] sm:max-w-[240px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'bg-[#161920] border-[#242935] text-slate-200 hover:border-slate-600'
                    : 'bg-slate-50 border-[#E2E8F0] text-slate-800 hover:bg-slate-100'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
                <span className="truncate font-mono text-[11px]">
                  {currentRoot ? formatDisplayPath(currentRoot) : 'Select folder'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              </button>

              {rootMenuOpen && (
                <div
                  role="menu"
                  className={`absolute left-0 mt-1.5 w-64 rounded-xl border p-1.5 shadow-xl z-30 ${
                    isDark
                      ? 'bg-[#161920] border-[#242935] text-slate-200'
                      : 'bg-white border-[#E2E8F0] text-slate-800'
                  }`}
                >
                  {settings.savedRoots.length > 0 && (
                    <div className="mb-1">
                      <div
                        className={`px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                          isDark ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        Saved Roots
                      </div>
                      {settings.savedRoots.map((root) => {
                        const isActive = root === currentRoot;
                        return (
                          <button
                            key={root}
                            type="button"
                            role="menuitem"
                            onClick={() => handleSelectRoot(root)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                              isActive
                                ? isDark
                                  ? 'bg-indigo-500/15 text-slate-100'
                                  : 'bg-indigo-50 text-indigo-900'
                                : isDark
                                  ? 'hover:bg-white/[0.06]'
                                  : 'hover:bg-slate-100'
                            }`}
                          >
                            <span className="truncate font-mono text-[11px]">{formatDisplayPath(root)}</span>
                            {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className={`border-t pt-1 ${isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'}`}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleChooseFolder()}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isDark ? 'text-indigo-300 hover:bg-white/[0.06]' : 'text-indigo-600 hover:bg-slate-100'
                      }`}
                    >
                      <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Choose folder…</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {runtimeMode === 'preview' && (
              <span
                className={`hidden lg:inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  isDark
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                }`}
                title="Running in browser preview with interactive sample data"
              >
                Preview Mode
              </span>
            )}
          </div>

          {/* Center: Segmented Filter Control */}
          <nav
            aria-label="Filter projects"
            className={`inline-flex items-center rounded-lg border p-0.5 text-xs ${
              isDark ? 'bg-[#161920] border-[#242935]' : 'bg-slate-100 border-[#E2E8F0]'
            }`}
          >
            {(
              [
                { id: 'all', label: `All · ${projects.length}` },
                { id: 'stale', label: `Stale >${settings.staleDays}d · ${staleProjects.length}` },
                { id: 'large', label: '>500 MB' },
              ] as const
            ).map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 font-medium tabular-nums transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? isDark
                        ? 'bg-[#242935] text-white shadow-sm'
                        : 'bg-white text-[#0F172A] shadow-sm'
                      : isDark
                        ? 'text-[#94A3B8] hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right: ⌘K Search, ⌘R Rescan, Theme Toggle, Settings */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              title="Search & commands (⌘K)"
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#161920] text-[#94A3B8] hover:text-slate-100 hover:border-slate-600'
                  : 'border-[#E2E8F0] bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <kbd className="hidden md:inline font-sans text-[11px] opacity-80">⌘K</kbd>
            </button>

            <button
              type="button"
              disabled={isScanning || !currentRoot}
              onClick={() => void runScan(currentRoot)}
              aria-label="Rescan folder"
              title="Rescan (⌘R)"
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#161920] text-slate-300 hover:text-white hover:border-slate-600'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin text-indigo-400' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#161920] text-slate-300 hover:text-amber-300 hover:border-slate-600'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:text-indigo-600 hover:bg-slate-100'
              }`}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              title="Settings (⌘,)"
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'border-[#242935] bg-[#161920] text-slate-300 hover:text-white hover:border-slate-600'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Single-Column Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-28 space-y-3.5">
        <StorageBar
          projects={projects}
          totalSizeBytes={totalSizeBytes}
          selectedCount={selectedProjects.length}
          selectedBytes={selectedBytes}
          staleAutoSelectedCount={staleAutoSelectedStats.count}
          staleAutoSelectedBytes={staleAutoSelectedStats.bytes}
          isDark={isDark}
          isScanning={isScanning}
        />

        {scanError && (
          <div
            role="alert"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
              isDark
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{scanError}</span>
            </div>
            <button
              type="button"
              onClick={() => void runScan(currentRoot)}
              className="shrink-0 font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* High-Density Project List */}
        <section
          aria-label="Projects with node_modules"
          className={`overflow-hidden rounded-xl border ${
            isDark
              ? 'bg-[#161920] border-[#242935]'
              : 'bg-[#FFFFFF] border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
          }`}
        >
          {/* Compact table header bar */}
          <div
            className={`flex items-center gap-3 border-b px-3 py-2 text-[11px] font-medium ${
              isDark
                ? 'bg-[#13161C] border-[#242935] text-[#94A3B8]'
                : 'bg-slate-50/80 border-[#E2E8F0] text-slate-500'
            }`}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={allVisibleSelected}
              aria-label={allVisibleSelected ? 'Deselect all visible projects' : 'Select all visible projects'}
              disabled={visibleProjects.length === 0}
              onClick={handleToggleAllVisible}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                  allVisibleSelected
                    ? 'bg-[#059669] border-[#059669] text-white'
                    : isDark
                      ? 'border-slate-600 bg-[#0F1115]'
                      : 'border-slate-300 bg-white'
                }`}
              >
                {allVisibleSelected && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
              </span>
            </button>

            <div className="flex-1 min-w-0 flex items-center gap-2">
              <span>Project</span>
              {scanDurationMs !== null && !isScanning && (
                <span className="opacity-65 tabular-nums">
                  · scanned in {scanDurationMs}ms
                </span>
              )}
            </div>
            <div className="hidden sm:block w-24 text-center">Lockfile</div>
            <div className="w-12 text-right">Age</div>
            <div className="hidden md:block w-24 text-left">Share</div>
            <div className="w-20 text-right">Size</div>
            <div className="w-[60px] text-right">Actions</div>
          </div>

          {/* Body: Loading / Empty / Rows */}
          {isScanning && projects.length === 0 ? (
            <div className="divide-y divide-transparent p-3 space-y-2.5" aria-busy="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-11 rounded-lg animate-pulse ${
                    isDark ? 'bg-white/[0.04]' : 'bg-slate-100'
                  }`}
                />
              ))}
            </div>
          ) : visibleProjects.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div
                className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${
                  isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold">
                {projects.length === 0
                  ? 'All clean — no node_modules found'
                  : 'No projects match this filter'}
              </p>
              <p className={`mt-1 text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                {projects.length === 0
                  ? 'Everything in this root folder is spotless. Choose another folder or rescan anytime.'
                  : 'Switch back to All to view every scanned project.'}
              </p>
              {projects.length > 0 && activeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className={`mt-3 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isDark
                      ? 'border-[#242935] bg-[#0F1115] text-slate-200 hover:bg-white/[0.06]'
                      : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Show all {projects.length} projects
                </button>
              )}
            </div>
          ) : (
            <div role="rowgroup">
              {visibleProjects.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  rootPath={currentRoot}
                  maxSizeBytes={maxSizeBytes}
                  staleDays={settings.staleDays}
                  selected={selectedIds.has(project.id)}
                  isDark={isDark}
                  onToggle={handleToggleProject}
                  onInspect={setInspectedProject}
                  onReveal={(p) => void handleReveal(p)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Accessible 9-second Toast (pauses on hover/focus) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          onMouseEnter={() => {
            toastPausedRef.current = true;
          }}
          onMouseLeave={() => {
            toastPausedRef.current = false;
            toastLastTickRef.current = Date.now();
          }}
          onFocus={() => {
            toastPausedRef.current = true;
          }}
          onBlur={() => {
            toastPausedRef.current = false;
            toastLastTickRef.current = Date.now();
          }}
          className={`fixed bottom-[82px] left-1/2 z-30 -translate-x-1/2 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl max-w-[calc(100vw-2rem)] ${
            toast.tone === 'error'
              ? isDark
                ? 'bg-[#261419] border-red-500/40 text-red-200'
                : 'bg-red-50 border-red-200 text-red-900'
              : toast.tone === 'warning'
                ? isDark
                  ? 'bg-[#241D12] border-amber-500/40 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
                : isDark
                  ? 'bg-[#12241E] border-emerald-500/40 text-emerald-100'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.tone === 'error'
                ? 'text-red-500'
                : toast.tone === 'warning'
                  ? 'text-amber-500'
                  : 'text-emerald-500'
            }`}
            aria-hidden="true"
          />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <footer
        className={`fixed bottom-0 inset-x-0 z-20 border-t backdrop-blur-md transition-colors ${
          isDark
            ? 'bg-[#161920]/95 border-[#242935]'
            : 'bg-[#FFFFFF]/95 border-[#E2E8F0] shadow-[0_-2px_10px_rgba(15,23,42,0.04)]'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between gap-4 px-4">
          {/* Left: selection summary + safety note + keyboard hints */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span
                className={`text-sm font-semibold tabular-nums ${
                  isDark ? 'text-slate-100' : 'text-[#0F172A]'
                }`}
              >
                {selectedProjects.length} selected · {formatBytes(selectedBytes)}
              </span>
              <span className={`text-xs ${isDark ? 'text-[#94A3B8]' : 'text-slate-500'}`}>
                Moves to Trash (reversible)
              </span>
            </div>
            <div
              className={`hidden sm:block mt-0.5 text-[11px] ${
                isDark ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              Space toggle · ⌘↵ clean · ⌘K search
            </div>
          </div>

          {/* Right: Clear ghost button + ONE emerald split primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={selectedProjects.length === 0 || isCleaning}
              onClick={handleClearSelection}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'text-[#94A3B8] hover:bg-white/[0.06] hover:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Clear
            </button>

            <div className="relative inline-flex rounded-lg shadow-sm" ref={splitMenuRef}>
              <button
                type="button"
                disabled={selectedProjects.length === 0 || isCleaning}
                onClick={() => void executeClean(false)}
                className="inline-flex items-center gap-2 rounded-l-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1"
              >
                {isCleaning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Cleaning…</span>
                  </>
                ) : (
                  <span>
                    {selectedProjects.length > 0
                      ? `Clean ${formatBytes(selectedBytes)}`
                      : 'Clean 0 B'}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={selectedProjects.length === 0 || isCleaning}
                aria-label="More clean options"
                aria-haspopup="menu"
                aria-expanded={splitMenuOpen}
                onClick={() => setSplitMenuOpen((prev) => !prev)}
                className="inline-flex items-center justify-center rounded-r-lg border-l border-emerald-700/60 bg-[#059669] px-2.5 py-2 text-white transition-colors hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {splitMenuOpen && (
                <div
                  role="menu"
                  className={`absolute right-0 bottom-full mb-2 w-52 rounded-xl border p-1.5 shadow-xl ${
                    isDark
                      ? 'bg-[#161920] border-[#242935] text-slate-200'
                      : 'bg-white border-[#E2E8F0] text-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSplitMenuOpen(false);
                      setPermModalOpen(true);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      isDark
                        ? 'text-red-400 hover:bg-red-500/10'
                        : 'text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Permanently…</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Progressive Disclosure Drawers & Modals */}
      <InspectorDrawer
        project={inspectedProject}
        selected={inspectedProject ? selectedIds.has(inspectedProject.id) : false}
        isDark={isDark}
        onClose={() => setInspectedProject(null)}
        onToggleSelect={handleToggleProject}
        onReveal={(p) => void handleReveal(p)}
      />

      <PermanentDeleteModal
        open={permModalOpen}
        projects={selectedProjects}
        totalBytes={selectedBytes}
        isDeleting={isCleaning}
        isDark={isDark}
        onCancel={() => setPermModalOpen(false)}
        onConfirm={() => void executeClean(true)}
      />

      <CommandPalette
        open={paletteOpen}
        projects={projects}
        rootPath={currentRoot}
        staleDays={settings.staleDays}
        selectedIds={selectedIds}
        isDark={isDark}
        onClose={() => setPaletteOpen(false)}
        onSelectProject={(project) => setInspectedProject(project)}
        onSelectStale={handleSelectStale}
        onClearSelection={handleClearSelection}
        onRescan={() => {
          if (currentRoot) void runScan(currentRoot);
        }}
        onChooseFolder={() => void handleChooseFolder()}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsDrawer
        open={settingsOpen}
        staleDays={settings.staleDays}
        autoScanOnLaunch={settings.autoScanOnLaunch}
        theme={theme}
        savedRoots={settings.savedRoots}
        currentRoot={currentRoot}
        isDark={isDark}
        onClose={() => setSettingsOpen(false)}
        onChangeStaleDays={handleChangeStaleDays}
        onChangeAutoScan={(enabled) =>
          updateSettings((prev) => ({ ...prev, autoScanOnLaunch: enabled }))
        }
        onChangeTheme={setTheme}
        onSelectRoot={handleSelectRoot}
        onRemoveRoot={handleRemoveRoot}
      />
    </div>
  );
};
