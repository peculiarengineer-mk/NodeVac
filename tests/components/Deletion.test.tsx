import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Deletion } from '@/renderer/features/deletion/Deletion';
import { BrowserRouter } from 'react-router-dom';

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Deletion Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render deletion interface', () => {
    renderWithRouter(<Deletion />);
    
    expect(screen.getByText(/Deletion Manager/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Queue/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Safety/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Recovery/i })).toBeInTheDocument();
  });

  it('should add files to deletion queue', async () => {
    renderWithRouter(<Deletion />);
    
    const addButton = screen.getByRole('button', { name: /Add Files/i });
    await userEvent.click(addButton);

    // Mock file selection
    const files = ['/test/file1.txt', '/test/file2.txt'];
    
    await waitFor(() => {
      files.forEach(file => {
        expect(screen.getByText(file)).toBeInTheDocument();
      });
    });
  });

  it('should delete selected files', async () => {
    vi.mocked(window.electronAPI.deletion.deleteFiles).mockResolvedValue({
      success: true,
      data: [
        { path: '/test/file.txt', success: true, type: 'file', size: 1000 }
      ]
    });

    renderWithRouter(<Deletion />);
    
    // Select files
    const checkbox = screen.getByRole('checkbox', { name: /Select all/i });
    await userEvent.click(checkbox);

    // Delete
    const deleteButton = screen.getByRole('button', { name: /Delete Selected/i });
    await userEvent.click(deleteButton);

    // Confirm
    const confirmButton = await screen.findByRole('button', { name: /Confirm/i });
    await userEvent.click(confirmButton);

    expect(window.electronAPI.deletion.deleteFiles).toHaveBeenCalled();
  });

  it('should show safety settings', async () => {
    renderWithRouter(<Deletion />);
    
    const safetyTab = screen.getByRole('tab', { name: /Safety/i });
    await userEvent.click(safetyTab);

    expect(screen.getByLabelText(/Move to trash/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Create backup/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Skip system files/i)).toBeInTheDocument();
  });

  it('should configure protected paths', async () => {
    renderWithRouter(<Deletion />);
    
    const safetyTab = screen.getByRole('tab', { name: /Safety/i });
    await userEvent.click(safetyTab);

    const pathInput = screen.getByPlaceholderText(/path\/to\/protect/i);
    await userEvent.type(pathInput, '/System/Library');

    const addButton = screen.getByRole('button', { name: /Add Path/i });
    await userEvent.click(addButton);

    expect(screen.getByText('/System/Library')).toBeInTheDocument();
  });

  it('should show recovery panel', async () => {
    const mockRecoveryInfo = {
      available: [
        {
          path: '/backup/file.txt',
          originalPath: '/original/file.txt',
          type: 'file',
          size: 1000,
          deletedAt: new Date(),
          backupLocation: '/backup',
          isRecoverable: true
        }
      ],
      totalSize: 1000,
      oldestBackup: new Date()
    };

    vi.mocked(window.electronAPI.deletion.getRecoveryInfo).mockResolvedValue({
      success: true,
      data: mockRecoveryInfo
    });

    renderWithRouter(<Deletion />);
    
    const recoveryTab = screen.getByRole('tab', { name: /Recovery/i });
    await userEvent.click(recoveryTab);

    await waitFor(() => {
      expect(screen.getByText('/original/file.txt')).toBeInTheDocument();
    });
  });

  it('should recover deleted files', async () => {
    vi.mocked(window.electronAPI.deletion.recoverFiles).mockResolvedValue({
      success: true,
      data: [
        { path: '/original/file.txt', success: true, type: 'file', size: 1000 }
      ]
    });

    renderWithRouter(<Deletion />);
    
    const recoveryTab = screen.getByRole('tab', { name: /Recovery/i });
    await userEvent.click(recoveryTab);

    const recoverButton = await screen.findByRole('button', { name: /Recover/i });
    await userEvent.click(recoverButton);

    expect(window.electronAPI.deletion.recoverFiles).toHaveBeenCalled();
  });

  it('should display deletion history', async () => {
    renderWithRouter(<Deletion />);
    
    const historyTab = screen.getByRole('tab', { name: /History/i });
    await userEvent.click(historyTab);

    expect(screen.getByText(/Total Operations/i)).toBeInTheDocument();
    expect(screen.getByText(/Successful/i)).toBeInTheDocument();
    expect(screen.getByText(/Failed/i)).toBeInTheDocument();
  });
});