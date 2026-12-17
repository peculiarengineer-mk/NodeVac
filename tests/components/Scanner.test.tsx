import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Scanner } from '@/renderer/features/scanner/Scanner';
import { BrowserRouter } from 'react-router-dom';

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Scanner Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render scanner interface', () => {
    renderWithRouter(<Scanner />);
    
    expect(screen.getByText(/Scanner/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Scan/i })).toBeInTheDocument();
  });

  it('should show configuration panel', () => {
    renderWithRouter(<Scanner />);
    
    expect(screen.getByLabelText(/Path/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Pattern/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Recursive/i)).toBeInTheDocument();
  });

  it('should handle directory selection', async () => {
    const mockPath = '/Users/test/Documents';
    vi.mocked(window.electronAPI.scanner.selectDirectory).mockResolvedValue({
      success: true,
      data: mockPath
    });

    renderWithRouter(<Scanner />);
    
    const browseButton = screen.getByRole('button', { name: /Browse/i });
    await userEvent.click(browseButton);

    await waitFor(() => {
      expect(screen.getByDisplayValue(mockPath)).toBeInTheDocument();
    });
  });

  it('should start scan with correct options', async () => {
    vi.mocked(window.electronAPI.scanner.scan).mockResolvedValue({
      success: true,
      data: []
    });

    renderWithRouter(<Scanner />);
    
    const pathInput = screen.getByLabelText(/Path/i);
    await userEvent.clear(pathInput);
    await userEvent.type(pathInput, '/test/path');

    const patternInput = screen.getByLabelText(/Pattern/i);
    await userEvent.clear(patternInput);
    await userEvent.type(patternInput, '*.js');

    const scanButton = screen.getByRole('button', { name: /Start Scan/i });
    await userEvent.click(scanButton);

    expect(window.electronAPI.scanner.scan).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/test/path',
        pattern: '*.js'
      })
    );
  });

  it('should display scan progress', async () => {
    const mockProgress = {
      progress: 50,
      current: '/test/file.js',
      timestamp: Date.now()
    };

    let progressCallback: any;
    vi.mocked(window.electronAPI.scanner.onProgress).mockImplementation((cb) => {
      progressCallback = cb;
      return () => {};
    });

    renderWithRouter(<Scanner />);
    
    // Trigger progress update
    if (progressCallback) {
      progressCallback(mockProgress);
    }

    await waitFor(() => {
      expect(screen.getByText(/50%/)).toBeInTheDocument();
      expect(screen.getByText(/\/test\/file\.js/)).toBeInTheDocument();
    });
  });

  it('should display scan results', async () => {
    const mockResults = [
      { path: '/test/file1.js', size: 1000, type: 'file', modified: new Date() },
      { path: '/test/file2.js', size: 2000, type: 'file', modified: new Date() }
    ];

    vi.mocked(window.electronAPI.scanner.scan).mockResolvedValue({
      success: true,
      data: mockResults
    });

    renderWithRouter(<Scanner />);
    
    const scanButton = screen.getByRole('button', { name: /Start Scan/i });
    await userEvent.click(scanButton);

    await waitFor(() => {
      expect(screen.getByText('/test/file1.js')).toBeInTheDocument();
      expect(screen.getByText('/test/file2.js')).toBeInTheDocument();
    });
  });

  it('should handle scan cancellation', async () => {
    vi.mocked(window.electronAPI.scanner.cancel).mockResolvedValue({
      success: true
    });

    renderWithRouter(<Scanner />);
    
    // Start scan
    const scanButton = screen.getByRole('button', { name: /Start Scan/i });
    await userEvent.click(scanButton);

    // Cancel scan
    const cancelButton = await screen.findByRole('button', { name: /Cancel/i });
    await userEvent.click(cancelButton);

    expect(window.electronAPI.scanner.cancel).toHaveBeenCalled();
  });

  it('should filter results', async () => {
    const mockResults = [
      { path: '/test/file1.js', size: 1000, type: 'file', modified: new Date() },
      { path: '/test/file2.txt', size: 2000, type: 'file', modified: new Date() }
    ];

    vi.mocked(window.electronAPI.scanner.scan).mockResolvedValue({
      success: true,
      data: mockResults
    });

    vi.mocked(window.electronAPI.scanner.filter).mockResolvedValue({
      success: true,
      data: [mockResults[0]]
    });

    renderWithRouter(<Scanner />);
    
    // Run scan
    await userEvent.click(screen.getByRole('button', { name: /Start Scan/i }));

    // Apply filter
    await waitFor(() => screen.getByRole('button', { name: /Filter/i }));
    
    const filterInput = screen.getByPlaceholderText(/Filter by extension/i);
    await userEvent.type(filterInput, '.js');
    
    const applyFilterButton = screen.getByRole('button', { name: /Apply Filter/i });
    await userEvent.click(applyFilterButton);

    await waitFor(() => {
      expect(screen.getByText('/test/file1.js')).toBeInTheDocument();
      expect(screen.queryByText('/test/file2.txt')).not.toBeInTheDocument();
    });
  });

  it('should export results', async () => {
    vi.mocked(window.electronAPI.scanner.export).mockResolvedValue({
      success: true,
      data: '/downloads/export.json'
    });

    renderWithRouter(<Scanner />);
    
    const exportButton = screen.getByRole('button', { name: /Export/i });
    await userEvent.click(exportButton);

    const jsonOption = screen.getByRole('menuitem', { name: /JSON/i });
    await userEvent.click(jsonOption);

    expect(window.electronAPI.scanner.export).toHaveBeenCalledWith(
      expect.any(Array),
      'json'
    );
  });
});