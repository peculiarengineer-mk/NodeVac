import React, { useState } from 'react';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { 
  DocumentDuplicateIcon, 
  TrashIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  FolderOpenIcon
} from '@heroicons/react/24/outline';

interface SavedState {
  id: string;
  name: string;
  description: string;
  data: any;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
  size: number;
}

interface StateManagerProps {
  states: SavedState[];
  onAdd: (state: Omit<SavedState, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdate: (id: string, updates: Partial<SavedState>) => void;
  onRemove: (id: string) => void;
}

export const StateManager: React.FC<StateManagerProps> = ({
  states,
  onAdd,
  onUpdate,
  onRemove
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [filterTag, setFilterTag] = useState<string>('');
  const [showNewStateForm, setShowNewStateForm] = useState(false);
  const [newStateName, setNewStateName] = useState('');
  const [newStateDescription, setNewStateDescription] = useState('');

  const filteredStates = filterTag
    ? states.filter(state => state.tags.includes(filterTag))
    : states;

  const allTags = Array.from(new Set(states.flatMap(s => s.tags)));

  const handleEdit = (state: SavedState) => {
    setEditingId(state.id);
    setEditName(state.name);
    setEditDescription(state.description);
  };

  const handleSaveEdit = (id: string) => {
    onUpdate(id, {
      name: editName,
      description: editDescription,
      updatedAt: new Date()
    });
    setEditingId(null);
  };

  const handleDuplicate = (state: SavedState) => {
    onAdd({
      name: `${state.name} (copy)`,
      description: state.description,
      data: state.data,
      tags: state.tags,
      size: state.size
    });
  };

  const handleCreateNew = () => {
    const currentState = {
      // Capture current application state
      scanner: window.localStorage.getItem('scanner-store'),
      deletion: window.localStorage.getItem('deletion-store'),
      persistence: window.localStorage.getItem('persistence-store')
    };

    onAdd({
      name: newStateName,
      description: newStateDescription,
      data: currentState,
      tags: [],
      size: JSON.stringify(currentState).length
    });

    setShowNewStateForm(false);
    setNewStateName('');
    setNewStateDescription('');
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="state-manager">
      <div className="manager-header">
        <div className="filter-section">
          {allTags.length > 0 && (
            <div className="tag-filter">
              <button
                className={`tag-button ${!filterTag ? 'active' : ''}`}
                onClick={() => setFilterTag('')}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  className={`tag-button ${filterTag === tag ? 'active' : ''}`}
                  onClick={() => setFilterTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          onClick={() => setShowNewStateForm(true)}
          variant="primary"
        >
          Save Current State
        </Button>
      </div>

      {showNewStateForm && (
        <Card className="new-state-form mb-4">
          <h3 className="font-semibold mb-3">Save Current State</h3>
          <div className="form-group">
            <Input
              value={newStateName}
              onChange={(e) => setNewStateName(e.target.value)}
              placeholder="State name"
              className="mb-2"
            />
            <Input
              value={newStateDescription}
              onChange={(e) => setNewStateDescription(e.target.value)}
              placeholder="Description (optional)"
              className="mb-3"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleCreateNew}
                disabled={!newStateName}
                variant="primary"
                size="sm"
              >
                Save
              </Button>
              <Button
                onClick={() => {
                  setShowNewStateForm(false);
                  setNewStateName('');
                  setNewStateDescription('');
                }}
                variant="secondary"
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {filteredStates.length === 0 ? (
        <Card className="text-center py-12">
          <FolderOpenIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">
            No saved states found
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
            Save your current application state to restore it later
          </p>
        </Card>
      ) : (
        <div className="states-grid">
          {filteredStates.map((state) => (
            <Card key={state.id} className="state-card">
              {editingId === state.id ? (
                <div className="edit-mode">
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mb-2"
                  />
                  <Input
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="mb-3"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleSaveEdit(state.id)}
                    >
                      <CheckIcon className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingId(null)}
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="state-header">
                    <h3 className="font-semibold">{state.name}</h3>
                    <div className="state-actions">
                      <button
                        onClick={() => handleEdit(state)}
                        className="action-button"
                        title="Edit"
                      >
                        <PencilIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(state)}
                        className="action-button"
                        title="Duplicate"
                      >
                        <DocumentDuplicateIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onRemove(state.id)}
                        className="action-button text-red-500"
                        title="Delete"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  {state.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      {state.description}
                    </p>
                  )}

                  <div className="state-meta">
                    <span className="meta-item">
                      {formatSize(state.size)}
                    </span>
                    <span className="meta-separator">•</span>
                    <span className="meta-item">
                      {new Date(state.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {state.tags.length > 0 && (
                    <div className="state-tags">
                      {state.tags.map(tag => (
                        <span key={tag} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}

                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-3 w-full"
                    onClick={() => {
                      // Restore this state
                      const data = state.data;
                      if (data.scanner) {
                        window.localStorage.setItem('scanner-store', data.scanner);
                      }
                      if (data.deletion) {
                        window.localStorage.setItem('deletion-store', data.deletion);
                      }
                      if (data.persistence) {
                        window.localStorage.setItem('persistence-store', data.persistence);
                      }
                      window.location.reload();
                    }}
                  >
                    Restore State
                  </Button>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};