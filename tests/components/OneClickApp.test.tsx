import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../src/renderer/contexts/ThemeContext';
import { OneClickApp } from '../../src/renderer/features/oneclick/OneClickApp';

function renderApp() {
  return render(
    <ThemeProvider defaultTheme="dark">
      <OneClickApp />
    </ThemeProvider>
  );
}

async function waitForDemoScan() {
  await screen.findByRole(
    'checkbox',
    { name: /Select acme-web-monorepo/i },
    { timeout: 3000 }
  );
  return screen.getByRole('region', { name: /Projects with node_modules/i });
}

describe('OneClickApp', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders scanned demo projects, shows tab counts, and displays the Herdr-style Needs Approval banner', async () => {
    renderApp();

    const listRegion = await waitForDemoScan();
    expect(within(listRegion).getByRole('checkbox', { name: /Select acme-web-monorepo/i })).toBeInTheDocument();
    expect(within(listRegion).getByRole('checkbox', { name: /Select realtime-collab-app/i })).toBeInTheDocument();
    expect(within(listRegion).getByRole('checkbox', { name: /Select nodevac-desktop/i })).toBeInTheDocument();

    // Filter tab counts: 10 total, 7 stale (>30d), 7 large (>500 MB), 2 worktrees
    const filterNav = screen.getByRole('navigation', { name: /filter projects/i });
    expect(within(filterNav).getByRole('button', { name: /All · 10/i })).toBeInTheDocument();
    expect(within(filterNav).getByRole('button', { name: /Stale >30d · 7/i })).toBeInTheDocument();
    expect(within(filterNav).getByRole('button', { name: />500 MB · 7/i })).toBeInTheDocument();
    expect(within(filterNav).getByRole('button', { name: /Worktrees · 2/i })).toBeInTheDocument();

    // Herdr-style AgentInboxBanner ("Needs Approval")
    const inboxSection = screen.getByRole('region', { name: /agent approval inbox/i });
    expect(within(inboxSection).getAllByText('Needs Approval').length).toBeGreaterThan(0);
    expect(within(inboxSection).getByText(/Clean 2 idle worktrees/i)).toBeInTheDocument();
    expect(within(inboxSection).getAllByRole('button', { name: /Approve & Clean/i }).length).toBeGreaterThan(0);
  });

  it('excludes agentActive projects from auto-selection', async () => {
    renderApp();

    await waitForDemoScan();

    // Stale + lockfile project should be auto-selected
    const acmeCheckbox = screen.getByRole('checkbox', { name: /Select acme-web-monorepo/i });
    expect(acmeCheckbox).toHaveAttribute('aria-checked', 'true');

    // Active agent projects MUST be excluded from auto-selection
    const collabCheckbox = screen.getByRole('checkbox', { name: /Select realtime-collab-app/i });
    const desktopCheckbox = screen.getByRole('checkbox', { name: /Select nodevac-desktop/i });
    expect(collabCheckbox).toHaveAttribute('aria-checked', 'false');
    expect(desktopCheckbox).toHaveAttribute('aria-checked', 'false');
  });

  it('opens AgentConversationDrawer with color-coded messages and opens ArtifactViewerModal on artifact click', async () => {
    const user = userEvent.setup();
    renderApp();

    await waitForDemoScan();

    // Open Agent & Artifacts drawer
    const agentButton = screen.getByRole('button', { name: /Open Agent & Artifacts/i });
    await user.click(agentButton);

    const drawer = await screen.findByRole('dialog', { name: /Agent/i });
    expect(drawer).toBeInTheDocument();

    // Verify clickable artifact card is present (e.g. disk-audit.md)
    expect(within(drawer).getByText('disk-audit.md')).toBeInTheDocument();
    const viewArtifactButtons = within(drawer).getAllByRole('button', { name: /View Artifact/i });
    expect(viewArtifactButtons.length).toBeGreaterThan(0);

    // Click the artifact card action to open ArtifactViewerModal
    await user.click(viewArtifactButtons[0]);

    await waitFor(() => {
      const closeModalBtn = screen.getByRole('button', { name: /Close artifact viewer/i });
      expect(closeModalBtn).toBeInTheDocument();
    });
    expect(screen.getByText(/NodeVac Disk Audit Report/i)).toBeInTheDocument();
  });

  it('filters visible projects via inline search and restores them when cleared', async () => {
    const user = userEvent.setup();
    renderApp();

    const listRegion = await waitForDemoScan();
    expect(within(listRegion).getAllByRole('row').length).toBe(10);

    const searchInput = screen.getByRole('textbox', { name: /Search projects/i });
    await user.type(searchInput, 'shader');

    expect(within(listRegion).getByText('shader-playground')).toBeInTheDocument();
    expect(within(listRegion).queryByText('acme-web-monorepo')).not.toBeInTheDocument();
    expect(within(listRegion).getAllByRole('row').length).toBe(1);

    // Clear search using the clear X button
    const clearButton = screen.getByRole('button', { name: /Clear search/i });
    await user.click(clearButton);

    expect(searchInput).toHaveValue('');
    expect(within(listRegion).getByText('acme-web-monorepo')).toBeInTheDocument();
    expect(within(listRegion).getAllByRole('row').length).toBe(10);
  });
});
