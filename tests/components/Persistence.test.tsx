import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Persistence } from '@/renderer/features/persistence/Persistence';
import { BrowserRouter } from 'react-router-dom';

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Persistence Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render persistence interface', () => {
    renderWithRouter(<Persistence />);
    
    expect(screen.getByText(/Data Persistence/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /States/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Sync/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Backup/i })).toBeInTheDocument();
  });

  it('should save current state', async () => {
    vi.mocked(window.electronAPI.persistence.saveBackup).mockResolvedValue({
      success: true,
      data: { id: 'backup-123', path: '/backups/backup-123.json' }
    });

    renderWithRouter(<Persistence />);
    
    const saveButton = screen.getByRole('button', { name: /Save Current State/i });
    await userEvent.click(saveButton);

    const nameInput = await screen.findByPlaceholderText(/State name/i);
    await userEvent.type(nameInput, 'My Test State');

    const confirmButton = screen.getByRole('button', { name: /Save/i });
    await userEvent.click(confirmButton);

    expect(window.electronAPI.persistence.saveBackup).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'My Test State'
      })
    );
  });

  it('should list available backups', async () => {
    const mockBackups = [
      {
        id: 'backup-1',
        name: 'Backup 1',
        timestamp: new Date().toISOString(),
        size: 1000
      },
      {
        id: 'backup-2',
        name: 'Backup 2',
        timestamp: new Date().toISOString(),
        size: 2000
      }
    ];

    vi.mocked(window.electronAPI.persistence.listBackups).mockResolvedValue({
      success: true,
      data: mockBackups
    });

    renderWithRouter(<Persistence />);
    
    const backupTab = screen.getByRole('tab', { name: /Backup/i });
    await userEvent.click(backupTab);

    await waitFor(() => {
      expect(screen.getByText('Backup 1')).toBeInTheDocument();
      expect(screen.getByText('Backup 2')).toBeInTheDocument();
    });
  });

  it('should restore backup', async () => {
    vi.mocked(window.electronAPI.persistence.loadBackup).mockResolvedValue({
      success: true,
      data: {
        id: 'backup-1',
        name: 'Test Backup',
        data: { test: 'data' }
      }
    });

    renderWithRouter(<Persistence />);
    
    const backupTab = screen.getByRole('tab', { name: /Backup/i });
    await userEvent.click(backupTab);

    const restoreButton = await screen.findByRole('button', { name: /Restore/i });
    await userEvent.click(restoreButton);

    expect(window.electronAPI.persistence.loadBackup).toHaveBeenCalled();
  });

  it('should configure sync settings', async () => {
    renderWithRouter(<Persistence />);
    
    const syncTab = screen.getByRole('tab', { name: /Sync/i });
    await userEvent.click(syncTab);

    const enableSync = screen.getByLabelText(/Enable Sync/i);
    await userEvent.click(enableSync);

    const autoSync = screen.getByLabelText(/Auto Sync/i);
    await userEvent.click(autoSync);

    const intervalInput = screen.getByLabelText(/Sync Interval/i);
    await userEvent.clear(intervalInput);
    await userEvent.type(intervalInput, '15');

    expect(intervalInput).toHaveValue(15);
  });

  it('should manually trigger sync', async () => {
    vi.mocked(window.electronAPI.persistence.syncToLocal).mockResolvedValue({
      success: true,
      data: '/sync/app-state.json'
    });

    renderWithRouter(<Persistence />);
    
    const syncTab = screen.getByRole('tab', { name: /Sync/i });
    await userEvent.click(syncTab);

    const syncButton = screen.getByRole('button', { name: /Sync Now/i });
    await userEvent.click(syncButton);

    expect(window.electronAPI.persistence.syncToLocal).toHaveBeenCalled();
  });

  it('should export data', async () => {
    vi.mocked(window.electronAPI.persistence.exportData).mockResolvedValue({
      success: true,
      data: '/exports/data.json'
    });

    renderWithRouter(<Persistence />);
    
    const backupTab = screen.getByRole('tab', { name: /Backup/i });
    await userEvent.click(backupTab);

    const exportButton = await screen.findByRole('button', { name: /Export/i });
    await userEvent.click(exportButton);

    expect(window.electronAPI.persistence.exportData).toHaveBeenCalled();
  });

  it('should import data', async () => {
    vi.mocked(window.electronAPI.persistence.importData).mockResolvedValue({
      success: true,
      data: { test: 'imported' }
    });

    renderWithRouter(<Persistence />);
    
    const backupTab = screen.getByRole('tab', { name: /Backup/i });
    await userEvent.click(backupTab);

    const importButton = screen.getByRole('button', { name: /Import/i });
    
    // Simulate file selection
    const file = new File(['test'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/Import/i);
    
    await userEvent.upload(input, file);

    expect(window.electronAPI.persistence.importData).toHaveBeenCalled();
  });
});