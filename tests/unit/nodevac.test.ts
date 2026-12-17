import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAgentPrompt,
  buildAgentsMdSnippet,
  formatRelativePath,
  type ProjectItem,
} from '../../src/renderer/types/nodevac';
import { buildAgentProposals } from '../../src/renderer/services/tauriBridge';
import {
  getModifierSymbol,
  isIOS,
  isMacOS,
  isTouchDevice,
} from '../../src/renderer/utils/platform';

function makeProject(overrides: Partial<ProjectItem> = {}): ProjectItem {
  const name = overrides.name ?? 'sample-app';
  const projectPath = overrides.projectPath ?? `/Users/dev/projects/${name}`;
  const nodeModulesPath = overrides.nodeModulesPath ?? `${projectPath}/node_modules`;
  return {
    id: overrides.id ?? nodeModulesPath,
    name,
    projectPath,
    nodeModulesPath,
    sizeBytes: overrides.sizeBytes ?? 300 * 1024 * 1024,
    fileCount: overrides.fileCount ?? 10000,
    lastModifiedMs: overrides.lastModifiedMs ?? Date.now() - 45 * 24 * 60 * 60 * 1000,
    ageDays: overrides.ageDays ?? 45,
    packageManager: overrides.packageManager ?? 'pnpm',
    hasLockfile: overrides.hasLockfile ?? true,
    isWorktree: overrides.isWorktree ?? false,
    agentActive: overrides.agentActive ?? false,
    agentName: overrides.agentName ?? null,
    gitBranch: overrides.gitBranch ?? null,
  };
}

describe('formatRelativePath', () => {
  it('strips the root prefix and returns the relative subpath', () => {
    expect(
      formatRelativePath('/Users/dev/projects/work/acme-web', '/Users/dev/projects')
    ).toBe('work/acme-web');
    expect(
      formatRelativePath('/Users/dev/projects/work/acme-web', '/Users/dev/projects/')
    ).toBe('work/acme-web');
  });

  it('returns "." when projectPath matches rootPath', () => {
    expect(formatRelativePath('/Users/dev/projects', '/Users/dev/projects')).toBe('.');
    expect(formatRelativePath('/Users/dev/projects/', '/Users/dev/projects')).toBe('.');
  });

  it('returns formatted display path for unrelated paths', () => {
    expect(formatRelativePath('/Users/dev/other/app', '/Users/dev/projects')).toBe('~/other/app');
    expect(formatRelativePath('/Users/dev/projects2/app', '/Users/dev/projects')).toBe(
      '~/projects2/app'
    );
  });
});

describe('buildAgentPrompt', () => {
  it('includes project name, path, restore command, and git branch when present', () => {
    const project = makeProject({
      name: 'realtime-collab-app',
      projectPath: '/Users/dev/projects/work/realtime-collab-app',
      packageManager: 'pnpm',
      gitBranch: 'feat/live-cursors',
    });

    const reinstall = buildAgentPrompt(project, 'reinstall');
    expect(reinstall).toContain('realtime-collab-app');
    expect(reinstall).toContain('/Users/dev/projects/work/realtime-collab-app');
    expect(reinstall).toContain('pnpm install');
    expect(reinstall).toContain('feat/live-cursors');

    const audit = buildAgentPrompt(project, 'audit');
    expect(audit).toContain('Audit');
    expect(audit).toContain('pnpm install');
    expect(audit).toContain('feat/live-cursors');

    const inspect = buildAgentPrompt(project, 'inspect');
    expect(inspect).toContain('Inspect');
    expect(inspect).toContain('realtime-collab-app');
    expect(inspect).toContain('pnpm install');
  });

  it('handles projects without a git branch and maps npm restore command', () => {
    const project = makeProject({
      name: 'legacy-app',
      projectPath: '/Users/dev/projects/legacy-app',
      packageManager: 'npm',
      gitBranch: null,
    });

    const prompt = buildAgentPrompt(project, 'reinstall');
    expect(prompt).toContain('legacy-app');
    expect(prompt).toContain('npm ci');
    expect(prompt).not.toContain('on branch');
  });
});

describe('buildAgentsMdSnippet', () => {
  it('returns tailored AGENTS.md snippets for each provider', () => {
    expect(buildAgentsMdSnippet('herdr')).toContain('Herdr');
    expect(buildAgentsMdSnippet('claude')).toContain('Claude');
    expect(buildAgentsMdSnippet('codex')).toContain('Codex');
    expect(buildAgentsMdSnippet('custom')).toContain('NodeVac');
  });
});

describe('buildAgentProposals', () => {
  it('generates a proposal for idle worktrees and excludes agentActive and protectedIds', () => {
    const idleWt1 = makeProject({
      name: 'docs-site-astro',
      isWorktree: true,
      agentActive: false,
      sizeBytes: 486 * 1024 * 1024,
      ageDays: 39,
    });
    const idleWt2 = makeProject({
      name: 'stripe-webhook-demo',
      isWorktree: true,
      agentActive: false,
      sizeBytes: 342 * 1024 * 1024,
      ageDays: 54,
    });
    const activeWt = makeProject({
      name: 'active-agent-wt',
      isWorktree: true,
      agentActive: true,
      agentName: 'Herdr · Claude',
      sizeBytes: 600 * 1024 * 1024,
      ageDays: 10,
    });
    const protectedWt = makeProject({
      name: 'protected-wt',
      isWorktree: true,
      agentActive: false,
      sizeBytes: 400 * 1024 * 1024,
      ageDays: 60,
    });

    const proposals = buildAgentProposals(
      [idleWt1, idleWt2, activeWt, protectedWt],
      30,
      [protectedWt.id]
    );

    const worktreeProposal = proposals.find((p) => p.id === 'proposal-idle-worktrees');
    expect(worktreeProposal).toBeDefined();
    expect(worktreeProposal!.projectIds).toEqual([idleWt1.id, idleWt2.id]);
    expect(worktreeProposal!.projectIds).not.toContain(activeWt.id);
    expect(worktreeProposal!.projectIds).not.toContain(protectedWt.id);
    expect(worktreeProposal!.totalBytes).toBe(idleWt1.sizeBytes + idleWt2.sizeBytes);
  });

  it('generates a stale cleanup proposal while excluding active and protected projects', () => {
    const staleA = makeProject({
      name: 'stale-a',
      ageDays: 90,
      sizeBytes: 700 * 1024 * 1024,
    });
    const staleB = makeProject({
      name: 'stale-b',
      ageDays: 60,
      sizeBytes: 400 * 1024 * 1024,
    });
    const activeStale = makeProject({
      name: 'active-stale',
      ageDays: 100,
      sizeBytes: 900 * 1024 * 1024,
      agentActive: true,
    });
    const protectedStale = makeProject({
      name: 'protected-stale',
      ageDays: 120,
      sizeBytes: 800 * 1024 * 1024,
    });

    const proposals = buildAgentProposals(
      [staleA, staleB, activeStale, protectedStale],
      30,
      [protectedStale.id]
    );

    const staleProposal = proposals.find((p) => p.id === 'proposal-stale-cleanup');
    expect(staleProposal).toBeDefined();
    expect(staleProposal!.projectIds).toEqual([staleA.id, staleB.id]);
    expect(staleProposal!.totalBytes).toBe(staleA.sizeBytes + staleB.sizeBytes);
  });

  it('returns an empty list when no eligible projects exist', () => {
    const recent = makeProject({ name: 'fresh-app', ageDays: 2, isWorktree: false });
    const active = makeProject({ name: 'busy-app', ageDays: 90, isWorktree: true, agentActive: true });
    expect(buildAgentProposals([recent, active], 30, [])).toEqual([]);
  });
});

describe('platform utils', () => {
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
    });
  });

  it('detects macOS and returns command symbol', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        platform: 'MacIntel',
        maxTouchPoints: 0,
      },
      configurable: true,
    });
    expect(isIOS()).toBe(false);
    expect(isMacOS()).toBe(true);
    expect(getModifierSymbol()).toBe('⌘');
  });

  it('detects iOS and touch devices', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
        platform: 'iPhone',
        maxTouchPoints: 5,
      },
      configurable: true,
    });
    expect(isIOS()).toBe(true);
    expect(isMacOS()).toBe(false);
    expect(isTouchDevice()).toBe(true);
    expect(getModifierSymbol()).toBe('⌘');
  });

  it('returns Ctrl+ on non-Apple platforms', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
        platform: 'Linux x86_64',
        maxTouchPoints: 0,
      },
      configurable: true,
    });
    expect(isIOS()).toBe(false);
    expect(isMacOS()).toBe(false);
    expect(getModifierSymbol()).toBe('Ctrl+');
  });
});
