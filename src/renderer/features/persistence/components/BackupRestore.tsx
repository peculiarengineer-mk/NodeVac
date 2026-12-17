import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';
import { 
  CloudArrowUpIcon, 
  CloudArrowDownIcon,
  DocumentArrowDownIcon,
  DocumentArrowUpIcon,
  ArchiveBoxIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { formatBytes } from '../../../utils/format';

interface Backup {
  id: string;
  name: string;
  timestamp: Date;
  size: number;
  type: 'manual' | 'auto' | 'scheduled';
  description?: string;
}

interface BackupRestoreProps {
  backups: Backup[];
  selectedBackup: string | null;
  onSelectBackup: (id: string | null) => void;
  onCreateBackup: (name: string, description?: string) => Promise<void>;
  onRestoreBackup: (id: string) => Promise<void>;
  onExport: (id: string) => Promise<void>;
  onImport: (file: File) => Promise<void>;
}

export const BackupRestore: React.FC<BackupRestoreProps> = ({
  backups,
  selectedBackup,
  onSelectBackup,
  onCreateBackup,
  onRestoreBackup,
  onExport,
  onImport
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [backupName, setBackupName] = useState('');
  const [backupDescription, setBackupDescription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleCreateBackup = async () => {
    if (!backupName) return;
    
    setIsProcessing(true);
    setStatus(null);
    
    try {
      await onCreateBackup(backupName, backupDescription);
      setStatus({
        type: 'success',
        message: 'Backup created successfully'
      });
      setShowCreateForm(false);
      setBackupName('');
      setBackupDescription('');
    } catch (error) {
      setStatus({
        type: 'error',
        message: `Failed to create backup: ${error.message}`
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedBackup) return;
    
    setIsProcessing(true);
    setStatus(null);
    
    try {
      await onRestoreBackup(selectedBackup);
      setStatus({
        type: 'success',
        message: 'Backup restored successfully'
      });
      onSelectBackup(null);
    } catch (error) {
      setStatus({
        type: 'error',
        message: `Failed to restore backup: ${error.message}`
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setIsProcessing(true);
    setStatus(null);
    
    try {
      await onImport(file);
      setStatus({
        type: 'success',
        message: 'Backup imported successfully'
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message: `Failed to import backup: ${error.message}`
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getBackupIcon = (type: string) => {
    switch (type) {
      case 'manual': return <CloudArrowUpIcon className="w-5 h-5 text-blue-500" />;
      case 'auto': return <ArchiveBoxIcon className="w-5 h-5 text-green-500" />;
      case 'scheduled': return <CloudArrowDownIcon className="w-5 h-5 text-purple-500" />;
      default: return <ArchiveBoxIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="backup-restore">
      <div className="backup-actions">
        <Button
          onClick={() => setShowCreateForm(true)}
          variant="primary"
        >
          <CloudArrowUpIcon className="w-4 h-4 mr-2" />
          Create Backup
        </Button>
        
        <label className="import-button">
          <input
            type="file"
            accept=".json,.backup"
            onChange={handleImport}
            className="hidden"
            disabled={isProcessing}
          />
          <Button variant="secondary" disabled={isProcessing}>
            <DocumentArrowUpIcon className="w-4 h-4 mr-2" />
            Import Backup
          </Button>
        </label>

        {selectedBackup && (
          <>
            <Button
              onClick={handleRestore}
              variant="success"
              disabled={isProcessing}
            >
              <CloudArrowDownIcon className="w-4 h-4 mr-2" />
              Restore Selected
            </Button>
            
            <Button
              onClick={() => onExport(selectedBackup)}
              variant="secondary"
              disabled={isProcessing}
            >
              <DocumentArrowDownIcon className="w-4 h-4 mr-2" />
              Export Selected
            </Button>
          </>
        )}
      </div>

      {status && (
        <Alert 
          type={status.type} 
          className="mt-4"
          onClose={() => setStatus(null)}
        >
          {status.message}
        </Alert>
      )}

      {showCreateForm && (
        <Card className="create-backup-form mt-4">
          <h3 className="font-semibold mb-3">Create New Backup</h3>
          <input
            type="text"
            value={backupName}
            onChange={(e) => setBackupName(e.target.value)}
            placeholder="Backup name"
            className="input mb-2"
          />
          <textarea
            value={backupDescription}
            onChange={(e) => setBackupDescription(e.target.value)}
            placeholder="Description (optional)"
            className="textarea mb-3"
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              onClick={handleCreateBackup}
              disabled={!backupName || isProcessing}
              variant="primary"
              size="sm"
            >
              Create
            </Button>
            <Button
              onClick={() => {
                setShowCreateForm(false);
                setBackupName('');
                setBackupDescription('');
              }}
              variant="secondary"
              size="sm"
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {backups.length === 0 ? (
        <Card className="text-center py-12 mt-4">
          <ArchiveBoxIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">
            No backups available
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
            Create a backup to save your current data
          </p>
        </Card>
      ) : (
        <div className="backup-list mt-4">
          {backups.map((backup) => (
            <div
              key={backup.id}
              className={`backup-item ${selectedBackup === backup.id ? 'selected' : ''}`}
              onClick={() => onSelectBackup(backup.id === selectedBackup ? null : backup.id)}
            >
              <div className="backup-icon">
                {getBackupIcon(backup.type)}
              </div>
              
              <div className="backup-details">
                <div className="backup-name">{backup.name}</div>
                {backup.description && (
                  <div className="backup-description">{backup.description}</div>
                )}
                <div className="backup-meta">
                  <span className="meta-item">
                    {formatBytes(backup.size)}
                  </span>
                  <span className="meta-separator">•</span>
                  <span className="meta-item">
                    {new Date(backup.timestamp).toLocaleString()}
                  </span>
                  <span className="meta-separator">•</span>
                  <span className="meta-item capitalize">
                    {backup.type}
                  </span>
                </div>
              </div>

              <button
                className="delete-button"
                onClick={(e) => {
                  e.stopPropagation();
                  // Handle delete
                }}
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};