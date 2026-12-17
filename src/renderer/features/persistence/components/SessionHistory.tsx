import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { 
  ClockIcon, 
  PlayIcon,
  PauseIcon,
  StopIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface Session {
  id: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // seconds
  actions: number;
  status: 'active' | 'paused' | 'completed';
  metadata: {
    scans?: number;
    deletions?: number;
    exports?: number;
    imports?: number;
  };
}

interface SessionHistoryProps {
  sessions: Session[];
  onRestore: (sessionId: string) => void;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  sessions,
  onRestore
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'all'>('all');

  const getFilteredSessions = () => {
    let filtered = [...sessions];

    // Apply status filter
    if (filter !== 'all') {
      filtered = filtered.filter(s => 
        filter === 'active' ? s.status === 'active' || s.status === 'paused' : s.status === 'completed'
      );
    }

    // Apply time range filter
    const now = new Date();
    switch (timeRange) {
      case 'today':
        filtered = filtered.filter(s => {
          const sessionDate = new Date(s.startTime);
          return sessionDate.toDateString() === now.toDateString();
        });
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(s => new Date(s.startTime) >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(s => new Date(s.startTime) >= monthAgo);
        break;
    }

    // Sort by start time, newest first
    return filtered.sort((a, b) => 
      new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <PlayIcon className="w-4 h-4 text-green-500" />;
      case 'paused': return <PauseIcon className="w-4 h-4 text-yellow-500" />;
      case 'completed': return <StopIcon className="w-4 h-4 text-gray-500" />;
      default: return null;
    }
  };

  const filteredSessions = getFilteredSessions();
  const activeSessions = sessions.filter(s => s.status === 'active').length;
  const totalActions = sessions.reduce((sum, s) => sum + s.actions, 0);
  const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0);

  return (
    <div className="session-history">
      <div className="history-stats">
        <Card className="stat-card">
          <div className="stat-value">{sessions.length}</div>
          <div className="stat-label">Total Sessions</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">{activeSessions}</div>
          <div className="stat-label">Active Now</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">{totalActions}</div>
          <div className="stat-label">Total Actions</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">{formatDuration(totalDuration)}</div>
          <div className="stat-label">Total Time</div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="history-filters">
          <div className="filter-group">
            <label className="filter-label">Status:</label>
            <div className="filter-buttons">
              {['all', 'active', 'completed'].map((f) => (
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

        {filteredSessions.length === 0 ? (
          <div className="empty-state">
            <ClockIcon className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              No sessions found
            </p>
          </div>
        ) : (
          <div className="session-list">
            {filteredSessions.map((session) => (
              <div key={session.id} className="session-item">
                <div className="session-status">
                  {getStatusIcon(session.status)}
                </div>

                <div className="session-details">
                  <div className="session-time">
                    {new Date(session.startTime).toLocaleString()}
                    {session.endTime && (
                      <> - {new Date(session.endTime).toLocaleTimeString()}</>
                    )}
                  </div>
                  <div className="session-meta">
                    <span className="meta-item">
                      Duration: {formatDuration(session.duration)}
                    </span>
                    <span className="meta-separator">•</span>
                    <span className="meta-item">
                      {session.actions} actions
                    </span>
                    {session.metadata.scans && (
                      <>
                        <span className="meta-separator">•</span>
                        <span className="meta-item">
                          {session.metadata.scans} scans
                        </span>
                      </>
                    )}
                    {session.metadata.deletions && (
                      <>
                        <span className="meta-separator">•</span>
                        <span className="meta-item">
                          {session.metadata.deletions} deletions
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {session.status === 'completed' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onRestore(session.id)}
                  >
                    <ArrowPathIcon className="w-4 h-4 mr-1" />
                    Restore
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};