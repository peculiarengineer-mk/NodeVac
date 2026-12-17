import React from 'react';
import {
  Cog6ToothIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

interface GlobalActionsProps {
  onSettingsClick?: () => void;
  onSearchClick?: () => void;
}

export const GlobalActions: React.FC<GlobalActionsProps> = ({
  onSettingsClick,
  onSearchClick
}) => {
  return (
    <div className="global-actions">
      {/* Global search */}
      <button
        className="global-action-btn"
        onClick={onSearchClick}
        aria-label="Global search"
        title="Search (Ctrl+K)"
      >
        <MagnifyingGlassIcon className="w-5 h-5" />
      </button>

      {/* Settings */}
      <button
        className="global-action-btn"
        onClick={onSettingsClick}
        aria-label="Settings"
        title="Settings"
      >
        <Cog6ToothIcon className="w-5 h-5" />
      </button>
    </div>
  );
};