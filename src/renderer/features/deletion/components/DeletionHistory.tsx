import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { 
  ClockIcon, 
  DocumentIcon,
  FolderIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { formatBytes } from '../../../utils/format';

interface HistoryItem {
  id: string;
  path: string;
  type: 'file' | 'directory';
  size: number;
  deletedAt: Date;
  status: 'success' | 'failed' | 'recovered';
  reason?: string;
  recoverable: boolean;
}

interface DeletionHistoryProps {
  history: HistoryItem[];
  onRestore: (item: HistoryItem) => void;
}

export const DeletionHistory: React.FC<DeletionHistoryProps> = ({
  history,
  onRestore
}) => {
  const [filter, setFilter] = useState<'all' | 'success' | 'failed' | 'recovered'>('all');
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'all'>('all');

  const getFilteredHistory = () => {
    let filtered = [...history];

    // Apply status filter
    if (filter !== 'all') {
      filtered = filtered.filter(item => item.status === filter);
    }

    // Apply time range filter
    const now = new Date();
    switch (timeRange) {
      case 'today':
        filtered = filtered.filter(item => {
          const deletedDate = new Date(item.deletedAt);
          return deletedDate.toDateString() === now.toDateString();
        });
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(item => new Date(item.deletedAt) >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(item => new Date(item.deletedAt) >= monthAgo);
        break;
    }

    // Sort by date, newest first
    return filtered.sort((a, b) => 
      new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircleIcon className="w-5 h-5 text-red-500" />;
      case 'recovered':
        return <ArrowPathIcon className="w-5 h-5 text-blue-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'failed': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'recovered': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const filteredHistory = getFilteredHistory();
  const stats = {
    total: history.length,
    success: history.filter(h => h.status === 'success').length,
    failed: history.filter(h => h.status === 'failed').length,
    recovered: history.filter(h => h.status === 'recovered').length
  };

  return (
    <div className="deletion-history">
      <Card className="mb-4">
        <div className="history-stats">
          <div className="stat-item">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Operations</div>
          </div>
          <div className="stat-item">
            <div className="stat-value text-green-600">{stats.success}</div>
            <div className="stat-label">Successful</div>
          </div>
          <div className="stat-item">
            <div className="stat-value text-red-600">{stats.failed}</div>
            <div className="stat-label">Failed</div>
          </div>
          <div className="stat-item">
            <div className="stat-value text-blue-600">{stats.recovered}</div>
            <div className="stat-label">Recovered</div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="history-filters">
          <div className="filter-group">
            <label className="filter-label">Status:</label>
            <div className="filter-buttons">
              {['all', 'success', 'failed', 'recovered'].map((f) => (
                <button
                  key={f}
                  className={`filter-button ${filter === f ? 'active' : ''}`}
                  onClick={() => setFilter(f as any)}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Time:</label>
            <div className="filter-buttons">
              {['today', 'week', 'month', 'all'].map((t) => (
                <button
                  key={t}
                  className={`filter-button ${timeRange === t ? 'active' : ''}`}
                  onClick={() => setTimeRange(t as any)}
                >
                  {t === 'all' ? 'All Time' : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="empty-state">
            <ClockIcon className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              No deletion history found
            </p>
          </div>
        ) : (
          <div className="history-list">
            {filteredHistory.map((item) => (
              <div key={item.id} className="history-item">
                <div className="item-icon">
                  {item.type === 'directory' ? (
                    <FolderIcon className="w-5 h-5" />
                  ) : (
                    <DocumentIcon className="w-5 h-5" />
                  )}
                </div>

                <div className="item-details">
                  <div className="item-path">{item.path}</div>
                  <div className="item-meta">
                    <span className="meta-item">
                      {formatBytes(item.size)}
                    </span>
                    <span className="meta-separator">•</span>
                    <span className="meta-item">
                      {new Date(item.deletedAt).toLocaleString()}
                    </span>
                    {item.reason && (
                      <>
                        <span className="meta-separator">•</span>
                        <span className="meta-item text-red-500">
                          {item.reason}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="item-actions">
                  <span className={`status-badge ${getStatusColor(item.status)}`}>
                    {getStatusIcon(item.status)}
                    <span className="ml-1">{item.status}</span>
                  </span>
                  
                  {item.recoverable && item.status !== 'recovered' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onRestore(item)}
                    >
                      Restore
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};