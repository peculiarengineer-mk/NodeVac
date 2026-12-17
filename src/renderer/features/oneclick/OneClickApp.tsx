import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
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
  buildAgentProposals,
  cleanProjects,
  getDefaultRoots,
  getRuntimeMode,
  openInHerdr,
  openTrash,
  pickDirectory,
  revealInFinder,
  scanProjects,
} from '../../services/tauriBridge';
import {
  buildAgentPrompt,
  formatBytes,
  formatDisplayPath,
  type AgentProposal,
  type AgentProvider,
  type FilterTab,
  type OneClickSettings,
  type ProjectItem,
  type SortDirection,
  type SortField,
} from '../../types/nodevac';
import { isIOS, isMacOS, isTouchDevice } from '../../utils/platform';
import { AgentConversationDrawer } from './AgentConversationDrawer';
import { AgentInboxBanner } from './AgentInboxBanner';
import { CommandPalette } from './CommandPalette';
import { InspectorDrawer } from './InspectorDrawer';
import { PermanentDeleteModal } from './PermanentDeleteModal';
import { ProjectRow } from './ProjectRow';
import { SettingsDrawer } from './SettingsDrawer';
import { StorageBar } from './StorageBar';

const SETTINGS_STORAGE_KEY = 'nodevac.oneclick.settings.v1';
const LARGE_THRESHOLD_BYTES = 500 * 1024 * 1024;
const TOAST_DURATION_MS = 9000;
const VALID_AGENT_PROVIDERS: ReadonlySet<AgentProvider> = new Set([
  'herdr',
  'claude',
  'codex',
  'custom',
]);

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'warning' | 'error';
  showOpenTrash?: boolean;
}

function loadSettings(): OneClickSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OneClickSettings>;
      const provider =
        typeof parsed.agentProvider === 'string' &&
        VALID_AGENT_PROVIDERS.has(parsed.agentProvider as AgentProvider)
          ? (parsed.agentProvider as AgentProvider)
          : 'herdr';

      return {
        staleDays:
          typeof parsed.staleDays === 'number' && parsed.staleDays > 0
            ? parsed.staleDays
            : 30,
        autoScanOnLaunch:
          typeof parsed.autoScanOnLaunch === 'boolean'
            ? parsed.autoScanOnLaunch
            : true,
        savedRoots: Array.isArray(parsed.savedRoots)
          ? parsed.savedRoots.filter((r): r is string => typeof r === 'string')
          : [],
        lastRootPath:
          typeof parsed.lastRootPath === 'string' ? parsed.lastRootPath : null,
        protectedIds: Array.isArray(parsed.protectedIds)
          ? parsed.protectedIds.filter((id): id is string => typeof id === 'string')
          : [],
        agentProvider: provider,
        herdrHost: typeof parsed.herdrHost === 'string' ? parsed.herdrHost : '',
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
    protectedIds: [],
    agentProvider: 'herdr',
    herdrHost: '',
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
  const ios = useMemo(() => isIOS(), []);
  const macDesktopOverlay = useMemo(
    () => runtimeMode === 'tauri' && isMacOS(),
    [runtimeMode]
  );
  const touchDevice = useMemo(() => isTouchDevice(), []);

  const [settings, setSettings] = useState<OneClickSettings>(() => loadSettings());
  const [currentRoot, setCurrentRoot] = useState<string>('');
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [scanDurationMs, setScanDurationMs] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('size');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [rootMenuOpen, setRootMenuOpen] = useState(false);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inspectedProject, setInspectedProject] = useState<ProjectItem | null>(null);
  const [permModalOpen, setPermModalOpen] = useState(false);

  const [agentChatOpen, setAgentChatOpen] = useState(false);
  const [agentInitialPrompt, setAgentInitialPrompt] = useState<string | null>(null);
  const [dismissedProposalIds, setDismissedProposalIds] = useState<Set<string>>(
    () => new Set()
  );

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastPausedRef = useRef(false);
  const toastRemainingRef = useRef(TOAST_DURATION_MS);
  const toastLastTickRef = useRef<number>(0);

  const rootMenuRef = useRef<HTMLDivElement>(null);
  const splitMenuRef = useRef<HTMLDivElement>(null);
  const scanRequestIdRef = useRef(0);

  const protectedSet = useMemo(
    () => new Set(settings.protectedIds),
    [settings.protectedIds]
  );

  const updateSettings = useCallback(
    (updater: (prev: OneClickSettings) => OneClickSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        saveSettings(next);
        return next;
      });
    },
    []
  );

  const showToast = useCallback(
    (
      message: string,
      tone: ToastState['tone'] = 'success',
      options?: { showOpenTrash?: boolean }
    ) => {
      toastRemainingRef.current = TOAST_DURATION_MS;
      toastLastTickRef.current = Date.now();
      toastPausedRef.current = false;
      setToast({
        id: Date.now(),
        message,
        tone,
        showOpenTrash: options?.showOpenTrash,
      });
    },
    []
  );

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
      if (
        rootMenuOpen &&
        rootMenuRef.current &&
        !rootMenuRef.current.contains(e.target as Node)
      ) {
        setRootMenuOpen(false);
      }
      if (
        splitMenuOpen &&
        splitMenuRef.current &&
        !splitMenuRef.current.contains(e.target as Node)
      ) {
        setSplitMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleMouseDown);
    return () => window.removeEventListener('mousedown', handleMouseDown);
  }, [rootMenuOpen, splitMenuOpen]);

  const computeAutoSelectedIds = useCallback(
    (items: ProjectItem[], staleDays: number, protectedIds: string[]) => {
      const protectedLookup = new Set(protectedIds);
      const next = new Set<string>();
      for (const item of items) {
        if (item.agentActive === true || protectedLookup.has(item.id)) {
          continue;
        }
        if (item.ageDays >= staleDays && item.hasLockfile) {
          next.add(item.id);
        }
      }
      return next;
    },
    []
  );

  const runScan = useCallback(
    async (
      targetRoot: string,
      staleDaysOverride?: number,
      protectedIdsOverride?: string[]
    ) => {
      if (!targetRoot) return;
      const reqId = ++scanRequestIdRef.current;
      setIsScanning(true);
      setScanError(null);
      setCurrentRoot(targetRoot);

      try {
        const summary = await scanProjects(targetRoot);
        if (reqId !== scanRequestIdRef.current) return;

        const sorted = [...summary.projects].sort(
          (a, b) => b.sizeBytes - a.sizeBytes
        );
        setProjects(sorted);
        setScanDurationMs(summary.scanDurationMs);
        const threshold = staleDaysOverride ?? settings.staleDays;
        const activeProtected = protectedIdsOverride ?? settings.protectedIds;
        setSelectedIds(computeAutoSelectedIds(sorted, threshold, activeProtected));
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
    [computeAutoSelectedIds, settings.protectedIds, settings.staleDays]
  );

  // Zero-click launch flow: load default roots -> pick saved or first -> auto-scan immediately
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const defaults = await getDefaultRoots();
        if (cancelled) return;

        const mergedRoots = Array.from(
          new Set([...settings.savedRoots, ...defaults])
        ).filter(Boolean);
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
            await runScan(initialRoot, settings.staleDays, settings.protectedIds);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setScanError(
            err instanceof Error ? err.message : 'Unable to load default folders'
          );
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
      showToast(
        err instanceof Error ? err.message : 'Could not open folder picker',
        'error'
      );
    }
  }, [handleSelectRoot, showToast]);

  const handleRemoveRoot = useCallback(
    (rootToRemove: string) => {
      updateSettings((prev) => {
        const remaining = prev.savedRoots.filter((r) => r !== rootToRemove);
        return {
          ...prev,
          savedRoots: remaining,
          lastRootPath:
            prev.lastRootPath === rootToRemove
              ? remaining[0] ?? null
              : prev.lastRootPath,
        };
      });
    },
    [updateSettings]
  );

  const handleChangeStaleDays = useCallback(
    (days: number) => {
      updateSettings((prev) => ({ ...prev, staleDays: days }));
      setSelectedIds(computeAutoSelectedIds(projects, days, settings.protectedIds));
    },
    [computeAutoSelectedIds, projects, settings.protectedIds, updateSettings]
  );

  const handleToggleProtect = useCallback(
    (id: string) => {
      const currentlyProtected = settings.protectedIds.includes(id);
      updateSettings((prev) => {
        const exists = prev.protectedIds.includes(id);
        return {
          ...prev,
          protectedIds: exists
            ? prev.protectedIds.filter((pid) => pid !== id)
            : [...prev.protectedIds, id],
        };
      });
      if (!currentlyProtected) {
        setSelectedIds((prev) => {
          if (!prev.has(id)) return prev;
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [settings.protectedIds, updateSettings]
  );

  const handleUnprotect = useCallback(
    (id: string) => {
      updateSettings((prev) => ({
        ...prev,
        protectedIds: prev.protectedIds.filter((pid) => pid !== id),
      }));
    },
    [updateSettings]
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
    setSelectedIds(
      computeAutoSelectedIds(projects, settings.staleDays, settings.protectedIds)
    );
  }, [computeAutoSelectedIds, projects, settings.protectedIds, settings.staleDays]);

  const handleSelectWorktrees = useCallback(() => {
    const next = new Set<string>();
    for (const item of projects) {
      if (item.isWorktree && !item.agentActive && !protectedSet.has(item.id)) {
        next.add(item.id);
      }
    }
    setSelectedIds(next);
  }, [projects, protectedSet]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleReveal = useCallback(
    async (project: ProjectItem) => {
      try {
        await revealInFinder(project.projectPath);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to reveal folder',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleOpenInHerdr = useCallback(
    async (path: string) => {
      try {
        await openInHerdr(path);
        if (runtimeMode === 'preview') {
          showToast(`Opened ${formatDisplayPath(path)} in Herdr`, 'success');
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to open workspace in Herdr',
          'error'
        );
      }
    },
    [runtimeMode, showToast]
  );

  const handleOpenTrash = useCallback(async () => {
    try {
      await openTrash();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to open Trash',
        'error'
      );
    }
  }, [showToast]);

  const handleOpenAgentChat = useCallback((initialPrompt?: string) => {
    if (initialPrompt && initialPrompt.trim().length > 0) {
      setAgentInitialPrompt(initialPrompt);
    } else {
      setAgentInitialPrompt(null);
    }
    setAgentChatOpen(true);
  }, []);

  const handleSortClick = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      } else {
        setSortField(field);
        setSortDirection(field === 'name' ? 'asc' : 'desc');
      }
    },
    [sortField]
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
    const autoItems = projects.filter(
      (p) =>
        p.ageDays >= settings.staleDays &&
        p.hasLockfile &&
        !p.agentActive &&
        !protectedSet.has(p.id)
    );
    return {
      count: autoItems.length,
      bytes: autoItems.reduce((sum, p) => sum + p.sizeBytes, 0),
    };
  }, [projects, protectedSet, settings.staleDays]);

  const largeProjects = useMemo(
    () => projects.filter((p) => p.sizeBytes >= LARGE_THRESHOLD_BYTES),
    [projects]
  );

  const worktreeProjects = useMemo(
    () => projects.filter((p) => Boolean(p.isWorktree)),
    [projects]
  );

  const activeAgentCount = useMemo(
    () => projects.filter((p) => Boolean(p.agentActive)).length,
    [projects]
  );

  const protectedCount = useMemo(
    () => projects.filter((p) => protectedSet.has(p.id)).length,
    [projects, protectedSet]
  );

  const worktreeBytes = useMemo(
    () =>
      projects
        .filter((p) => p.isWorktree && !p.agentActive && !protectedSet.has(p.id))
        .reduce((sum, p) => sum + p.sizeBytes, 0),
    [projects, protectedSet]
  );

  const activeProposals = useMemo(() => {
    const allProposals = buildAgentProposals(
      projects,
      settings.staleDays,
      settings.protectedIds
    );
    return allProposals.filter((p) => !dismissedProposalIds.has(p.id));
  }, [dismissedProposalIds, projects, settings.protectedIds, settings.staleDays]);

  const visibleProjects = useMemo(() => {
    let base: ProjectItem[];
    if (activeFilter === 'stale') {
      base = staleProjects;
    } else if (activeFilter === 'large') {
      base = largeProjects;
    } else if (activeFilter === 'worktrees') {
      base = worktreeProjects;
    } else {
      base = projects;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? base.filter((p) => {
          return (
            p.name.toLowerCase().includes(q) ||
            p.projectPath.toLowerCase().includes(q) ||
            p.packageManager.toLowerCase().includes(q) ||
            (p.gitBranch && p.gitBranch.toLowerCase().includes(q)) ||
            (p.agentName && p.agentName.toLowerCase().includes(q))
          );
        })
      : base;

    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      if (sortField === 'age') {
        return (a.ageDays - b.ageDays) * dir;
      }
      return (a.sizeBytes - b.sizeBytes) * dir;
    });
  }, [
    activeFilter,
    largeProjects,
    projects,
    searchQuery,
    sortDirection,
    sortField,
    staleProjects,
    worktreeProjects,
  ]);

  const selectedProjects = useMemo(
    () => projects.filter((p) => selectedIds.has(p.id)),
    [projects, selectedIds]
  );

  const selectedBytes = useMemo(
    () => selectedProjects.reduce((sum, p) => sum + p.sizeBytes, 0),
    [selectedProjects]
  );

  const allVisibleSelected =
    visibleProjects.length > 0 &&
    visibleProjects.every((p) => selectedIds.has(p.id));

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

  // Shared clean helper (Trash by default, or permanent delete)
  const executeCleanForProjects = useCallback(
    async (targets: ProjectItem[], permanent: boolean) => {
      if (targets.length === 0 || isCleaning) return;
      setSplitMenuOpen(false);
      setIsCleaning(true);

      const targetPaths = targets.map((p) => p.nodeModulesPath);
      try {
        const result = await cleanProjects(targetPaths, permanent);
        const succeededPaths = new Set(
          result.results.filter((r) => r.success).map((r) => r.path)
        );

        setProjects((prev) =>
          prev.filter((p) => !succeededPaths.has(p.nodeModulesPath))
        );
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const proj of targets) {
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
        const canOpenTrash = !permanent && !ios && result.successCount > 0;

        if (result.failedCount === 0) {
          showToast(
            permanent
              ? `Permanently deleted ${result.successCount} ${folderWord} (${freedLabel})`
              : `Moved ${result.successCount} ${folderWord} (${freedLabel}) to Trash — Recoverable from OS Trash`,
            'success',
            { showOpenTrash: canOpenTrash }
          );
        } else if (result.successCount > 0) {
          showToast(
            `${permanent ? 'Deleted' : 'Moved'} ${result.successCount} ${folderWord} (${freedLabel}); ${result.failedCount} failed`,
            'warning',
            { showOpenTrash: canOpenTrash }
          );
        } else {
          const firstErr = result.results.find((r) => r.error)?.error;
          showToast(
            firstErr
              ? `Clean failed: ${firstErr}`
              : 'Failed to clean selected folders',
            'error'
          );
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Clean operation failed',
          'error'
        );
      } finally {
        setIsCleaning(false);
        if (permanent) {
          setPermModalOpen(false);
        }
      }
    },
    [ios, isCleaning, showToast]
  );

  const executeClean = useCallback(
    async (permanent: boolean) => {
      await executeCleanForProjects(selectedProjects, permanent);
    },
    [executeCleanForProjects, selectedProjects]
  );

  const handleCleanIds = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      const targets = projects.filter((p) => idSet.has(p.id));
      if (targets.length === 0) return;
      await executeCleanForProjects(targets, false);
    },
    [executeCleanForProjects, projects]
  );

  const handleApproveProposalClean = useCallback(
    (proposal: AgentProposal) => {
      void handleCleanIds(proposal.projectIds);
    },
    [handleCleanIds]
  );

  const handleReviewProposal = useCallback(
    (proposal: AgentProposal) => {
      setSelectedIds(new Set(proposal.projectIds));
      setSearchQuery('');
      if (proposal.id === 'proposal-idle-worktrees' && worktreeProjects.length > 0) {
        setActiveFilter('worktrees');
      } else {
        setActiveFilter('all');
      }
      showToast(
        `Selected ${proposal.projectIds.length} ${proposal.projectIds.length === 1 ? 'project' : 'projects'} from "${proposal.title}"`,
        'success'
      );
    },
    [showToast, worktreeProjects.length]
  );

  const handleOpenProposalChat = useCallback(
    (proposal: AgentProposal) => {
      handleOpenAgentChat(
        `Review "${proposal.title}": ${proposal.description}`
      );
    },
    [handleOpenAgentChat]
  );

  const handleDismissProposal = useCallback((proposalId: string) => {
    setDismissedProposalIds((prev) => {
      const next = new Set(prev);
      next.add(proposalId);
      return next;
    });
  }, []);

  // Global keyboard shortcuts (⌘K, ⌘R, ⌘,, ⌘J, ⌘↵)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (key === 'j') {
        e.preventDefault();
        setAgentChatOpen((prev) => !prev);
      } else if (key === 'r') {
        e.preventDefault();
        if (currentRoot && !isScanning) {
          void runScan(currentRoot);
        }
      } else if (key === ',') {
        e.preventDefault();
        setSettingsOpen((prev) => !prev);
      } else if (e.key === 'Enter') {
        if (
          !permModalOpen &&
          !paletteOpen &&
          !settingsOpen &&
          !agentChatOpen &&
          selectedProjects.length > 0 &&
          !isCleaning
        ) {
          e.preventDefault();
          void executeClean(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    agentChatOpen,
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

  const filterTabs = useMemo(() => {
    const tabs: Array<{ id: FilterTab; label: string }> = [
      { id: 'all', label: `All · ${projects.length}` },
      {
        id: 'stale',
        label: `Stale >${settings.staleDays}d · ${staleProjects.length}`,
      },
      { id: 'large', label: `>500 MB · ${largeProjects.length}` },
    ];
    if (worktreeProjects.length > 0) {
      tabs.push({
        id: 'worktrees',
        label: `Worktrees · ${worktreeProjects.length}`,
      });
    }
    return tabs;
  }, [
    largeProjects.length,
    projects.length,
    settings.staleDays,
    staleProjects.length,
    worktreeProjects.length,
  ]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3 w-3 shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 shrink-0" aria-hidden="true" />
    );
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isDark ? 'bg-[#0F1115] text-slate-100' : 'bg-[#F8FAFC] text-[#0F172A]'
      }`}
    >
      {/* Native macOS Overlay Header + Responsive 2-Row iOS Header */}
      <header
        className={`sticky top-0 z-20 pt-safe border-b backdrop-blur-md transition-colors ${
          isDark
            ? 'bg-[#0F1115]/92 border-[#242935]'
            : 'bg-[#FFFFFF]/92 border-[#E2E8F0]'
        }`}
      >
        <div
          className={`tauri-drag mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-2 gap-y-2 py-2 sm:h-[50px] sm:flex-nowrap sm:gap-3 sm:py-0 pr-4 ${
            macDesktopOverlay ? 'pl-[78px]' : 'pl-4'
          }`}
        >
          {/* Left: Logo + Root Folder Dropdown */}
          <div className="order-1 flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669] text-white shadow-sm">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="hidden sm:inline text-sm font-semibold tracking-tight">
                NodeVac
              </span>
            </div>

            <span
              className={`hidden sm:inline text-xs ${
                isDark ? 'text-slate-700' : 'text-slate-300'
              }`}
              aria-hidden="true"
            >
              /
            </span>

            {/* Root folder dropdown */}
            <div className="relative tauri-no-drag" ref={rootMenuRef}>
              <button
                type="button"
                onClick={() => setRootMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={rootMenuOpen}
                className={`flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium max-w-[165px] sm:max-w-[220px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'bg-[#161920] border-[#242935] text-slate-200 hover:border-slate-600'
                    : 'bg-slate-50 border-[#E2E8F0] text-slate-800 hover:bg-slate-100'
                }`}
              >
                <FolderOpen
                  className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                  aria-hidden="true"
                />
                <span className="truncate font-mono text-[11px]">
                  {currentRoot ? formatDisplayPath(currentRoot) : 'Select folder'}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5 shrink-0 opacity-60"
                  aria-hidden="true"
                />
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
                            <span className="truncate font-mono text-[11px]">
                              {formatDisplayPath(root)}
                            </span>
                            {isActive && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div
                    className={`border-t pt-1 ${
                      isDark ? 'border-[#242935]' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleChooseFolder()}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isDark
                          ? 'text-indigo-300 hover:bg-white/[0.06]'
                          : 'text-indigo-600 hover:bg-slate-100'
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
                className={`hidden xl:inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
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

          {/* Segmented Filter Control (Row 2 full-width scrollable on <sm; Center on sm+) */}
          <nav
            aria-label="Filter projects"
            className={`tauri-no-drag order-3 basis-full overflow-x-auto sm:order-2 sm:basis-auto sm:overflow-visible`}
          >
            <div
              className={`inline-flex w-max min-w-full sm:min-w-0 items-center rounded-lg border p-0.5 text-xs ${
                isDark
                  ? 'bg-[#161920] border-[#242935]'
                  : 'bg-slate-100 border-[#E2E8F0]'
              }`}
            >
              {filterTabs.map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`flex-1 sm:flex-initial rounded-md px-2.5 py-1.5 sm:py-1 font-medium tabular-nums transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
            </div>
          </nav>

          {/* Right Controls: Agent Chat, Search, Rescan, Theme Toggle (sm+), Settings */}
          <div className="tauri-no-drag order-2 sm:order-3 flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAgentChat()}
              aria-label="Open Agent & Artifacts"
              title="Agent & Artifacts (⌘J)"
              className={`relative flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                agentChatOpen
                  ? isDark
                    ? 'border-violet-500/50 bg-violet-500/20 text-violet-200'
                    : 'border-violet-300 bg-violet-100 text-violet-900'
                  : isDark
                    ? 'border-violet-500/35 bg-violet-500/12 text-violet-200 hover:bg-violet-500/20 hover:border-violet-400/50'
                    : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
              }`}
            >
              <Bot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Agent</span>
              <kbd className="hidden lg:inline font-sans text-[10px] opacity-75">
                ⌘J
              </kbd>
              {activeProposals.length > 0 && (
                <span
                  className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold leading-none text-white tabular-nums"
                  aria-label={`${activeProposals.length} pending proposals`}
                >
                  {activeProposals.length}
                </span>
              )}
            </button>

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
              <kbd className="hidden lg:inline font-sans text-[11px] opacity-80">
                ⌘K
              </kbd>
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
                className={`h-3.5 w-3.5 ${
                  isScanning ? 'animate-spin text-indigo-400' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
          protectedCount={protectedCount}
          activeAgentCount={activeAgentCount}
          worktreeBytes={worktreeBytes}
        />

        <AgentInboxBanner
          proposals={activeProposals}
          isDark={isDark}
          isCleaning={isCleaning}
          onApproveClean={handleApproveProposalClean}
          onReviewProposal={handleReviewProposal}
          onOpenChat={handleOpenProposalChat}
          onDismiss={handleDismissProposal}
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
          {/* Inline Search, Sorting & Quick "Select Stale" Controls */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${
              isDark
                ? 'bg-[#13161C] border-[#242935]'
                : 'bg-slate-50/70 border-[#E2E8F0]'
            }`}
          >
            {/* Inline Search Input */}
            <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
              <Search
                className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects…"
                aria-label="Search projects"
                className={`w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isDark
                    ? 'bg-[#0F1115] border-[#242935] text-slate-100 placeholder:text-slate-500'
                    : 'bg-white border-[#E2E8F0] text-slate-900 placeholder:text-slate-400'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isDark
                      ? 'text-slate-400 hover:bg-white/[0.08] hover:text-slate-200'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Sort pills + Quick Select Stale */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Sort projects"
                className={`inline-flex items-center rounded-lg border p-0.5 text-[11px] font-medium ${
                  isDark
                    ? 'bg-[#0F1115] border-[#242935]'
                    : 'bg-white border-[#E2E8F0]'
                }`}
              >
                {(
                  [
                    { id: 'size', label: 'Size' },
                    { id: 'age', label: 'Age' },
                    { id: 'name', label: 'Name' },
                  ] as const
                ).map((option) => {
                  const active = sortField === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSortClick(option.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        active
                          ? isDark
                            ? 'bg-[#242935] text-white'
                            : 'bg-slate-100 text-slate-900'
                          : isDark
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      <span>{option.label}</span>
                      {renderSortIcon(option.id)}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={staleAutoSelectedStats.count === 0}
                onClick={handleSelectStale}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDark
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Select Stale</span>
              </button>
            </div>
          </div>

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
              aria-label={
                allVisibleSelected
                  ? 'Deselect all visible projects'
                  : 'Select all visible projects'
              }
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
                {allVisibleSelected && (
                  <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                )}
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
            <div className="hidden sm:block w-12 text-right">Age</div>
            <div className="hidden md:block w-24 text-left">Share</div>
            <div className="w-20 text-right">Size</div>
            <div className="hidden sm:block w-[124px] text-right">Actions</div>
          </div>

          {/* Body: Loading / Empty / Rows */}
          {isScanning && projects.length === 0 ? (
            <div
              className="divide-y divide-transparent p-3 space-y-2.5"
              aria-busy="true"
            >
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
                  isDark
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold">
                {projects.length === 0
                  ? 'All clean — no node_modules found'
                  : 'No projects match this filter'}
              </p>
              <p
                className={`mt-1 text-xs ${
                  isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                }`}
              >
                {projects.length === 0
                  ? 'Everything in this root folder is spotless. Choose another folder or rescan anytime.'
                  : searchQuery.trim()
                    ? 'Try clearing your search query or switching back to All.'
                    : 'Switch back to All to view every scanned project.'}
              </p>
              {projects.length > 0 &&
                (activeFilter !== 'all' || searchQuery.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('all');
                      setSearchQuery('');
                    }}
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
                  isProtected={protectedSet.has(project.id)}
                  onToggleProtect={handleToggleProtect}
                  onOpenInHerdr={(p) => void handleOpenInHerdr(p.projectPath)}
                  onAskAgent={(p) =>
                    handleOpenAgentChat(buildAgentPrompt(p, 'inspect'))
                  }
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
          {toast.tone === 'error' ? (
            <AlertCircle
              className="h-4 w-4 shrink-0 text-red-500"
              aria-hidden="true"
            />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-amber-500"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-500"
              aria-hidden="true"
            />
          )}
          <span>{toast.message}</span>
          {toast.showOpenTrash && !ios && (
            <button
              type="button"
              onClick={() => void handleOpenTrash()}
              className={`ml-1 shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isDark
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Open Trash
            </button>
          )}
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
        className={`fixed bottom-0 inset-x-0 z-20 pb-safe border-t backdrop-blur-md transition-colors ${
          isDark
            ? 'bg-[#161920]/95 border-[#242935]'
            : 'bg-[#FFFFFF]/95 border-[#E2E8F0] shadow-[0_-2px_10px_rgba(15,23,42,0.04)]'
        }`}
      >
        <div className="mx-auto flex min-h-[68px] max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:py-0">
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
              <span
                className={`text-xs ${
                  isDark ? 'text-[#94A3B8]' : 'text-slate-500'
                }`}
              >
                Moves to Trash (reversible)
              </span>
            </div>
            {!touchDevice && (
              <div
                className={`hidden sm:block mt-0.5 text-[11px] ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                Space toggle · ⌘↵ clean · ⌘K search · ⌘J agent
              </div>
            )}
          </div>

          {/* Right: Clear ghost button + ONE emerald split primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={selectedProjects.length === 0 || isCleaning}
              onClick={handleClearSelection}
              className={`min-h-[44px] sm:min-h-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isDark
                  ? 'text-[#94A3B8] hover:bg-white/[0.06] hover:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Clear
            </button>

            <div
              className="relative inline-flex rounded-lg shadow-sm"
              ref={splitMenuRef}
            >
              <button
                type="button"
                disabled={selectedProjects.length === 0 || isCleaning}
                onClick={() => void executeClean(false)}
                className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-l-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1"
              >
                {isCleaning ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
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
                className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center rounded-r-lg border-l border-emerald-700/60 bg-[#059669] px-2.5 py-2 text-white transition-colors hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1"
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
        isProtected={
          inspectedProject ? protectedSet.has(inspectedProject.id) : false
        }
        onToggleProtect={handleToggleProtect}
        onOpenInHerdr={(p) => void handleOpenInHerdr(p.projectPath)}
        onAskAgent={(_p, prompt) => handleOpenAgentChat(prompt)}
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
        onSelectWorktrees={handleSelectWorktrees}
        onOpenAgentChat={handleOpenAgentChat}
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
        agentProvider={settings.agentProvider}
        herdrHost={settings.herdrHost}
        protectedIds={settings.protectedIds}
        projects={projects}
        onChangeAgentProvider={(provider) =>
          updateSettings((prev) => ({ ...prev, agentProvider: provider }))
        }
        onChangeHerdrHost={(host) =>
          updateSettings((prev) => ({ ...prev, herdrHost: host }))
        }
        onUnprotect={handleUnprotect}
      />

      <AgentConversationDrawer
        open={agentChatOpen}
        isDark={isDark}
        agentProvider={settings.agentProvider}
        projects={projects}
        selectedIds={selectedIds}
        protectedIds={settings.protectedIds}
        initialPrompt={agentInitialPrompt}
        onClose={() => {
          setAgentChatOpen(false);
          setAgentInitialPrompt(null);
        }}
        onApproveSelectIds={(ids) => {
          setSelectedIds(new Set(ids));
          showToast(
            `Selected ${ids.length} ${ids.length === 1 ? 'project' : 'projects'}`,
            'success'
          );
        }}
        onApproveCleanIds={(ids) => void handleCleanIds(ids)}
        onOpenInHerdr={(path) => void handleOpenInHerdr(path)}
      />
    </div>
  );
};
