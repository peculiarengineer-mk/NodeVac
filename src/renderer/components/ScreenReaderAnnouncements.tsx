import React, { useState, useEffect, useRef } from 'react';

interface Announcement {
  id: string;
  message: string;
  priority: 'polite' | 'assertive';
  timestamp: number;
}

interface ScreenReaderAnnouncementsProps {
  // Props can be extended as needed
}

// Create a global announcements manager
class AnnouncementsManager {
  private listeners: ((announcements: Announcement[]) => void)[] = [];
  private announcements: Announcement[] = [];
  private nextId = 0;

  subscribe(listener: (announcements: Announcement[]) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    const announcement: Announcement = {
      id: String(this.nextId++),
      message,
      priority,
      timestamp: Date.now(),
    };

    this.announcements = [announcement, ...this.announcements.slice(0, 4)]; // Keep last 5
    this.listeners.forEach(listener => listener(this.announcements));

    // Auto-clear after 5 seconds
    setTimeout(() => {
      this.announcements = this.announcements.filter(a => a.id !== announcement.id);
      this.listeners.forEach(listener => listener(this.announcements));
    }, 5000);
  }

  clear() {
    this.announcements = [];
    this.listeners.forEach(listener => listener(this.announcements));
  }
}

export const announcementsManager = new AnnouncementsManager();

const ScreenReaderAnnouncements: React.FC<ScreenReaderAnnouncementsProps> = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const politeRef = useRef<HTMLDivElement>(null);
  const assertiveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = announcementsManager.subscribe(setAnnouncements);
    return unsubscribe;
  }, []);

  // Separate announcements by priority
  const politeAnnouncements = announcements.filter(a => a.priority === 'polite');
  const assertiveAnnouncements = announcements.filter(a => a.priority === 'assertive');

  return (
    <>
      {/* Polite announcements - won't interrupt screen reader */}
      <div
        ref={politeRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        role="status"
      >
        {politeAnnouncements.map(announcement => (
          <div key={announcement.id}>
            {announcement.message}
          </div>
        ))}
      </div>

      {/* Assertive announcements - will interrupt screen reader */}
      <div
        ref={assertiveRef}
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        role="alert"
      >
        {assertiveAnnouncements.map(announcement => (
          <div key={announcement.id}>
            {announcement.message}
          </div>
        ))}
      </div>
    </>
  );
};

// Convenience hooks for making announcements
export const useScreenReaderAnnouncements = () => {
  const announce = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
    announcementsManager.announce(message, priority);
  };

  const announceSelection = (selectedCount: number, totalCount: number, totalSize: string) => {
    if (selectedCount === 0) {
      announce('Selection cleared');
    } else if (selectedCount === totalCount) {
      announce(`All ${totalCount} items selected, total size ${totalSize}`);
    } else {
      announce(`${selectedCount} of ${totalCount} items selected, total size ${totalSize}`);
    }
  };

  const announceSorting = (column: string, direction: 'asc' | 'desc', isMultiColumn: boolean) => {
    const directionText = direction === 'asc' ? 'ascending' : 'descending';
    const multiText = isMultiColumn ? ' added to multi-column sort' : '';
    announce(`Table sorted by ${column} in ${directionText} order${multiText}`);
  };

  const announceFiltering = (filteredCount: number, totalCount: number, filterType?: string) => {
    if (filteredCount === totalCount) {
      announce('Filter cleared, showing all items');
    } else {
      const filterText = filterType ? ` by ${filterType}` : '';
      announce(`Filtered${filterText}, showing ${filteredCount} of ${totalCount} items`);
    }
  };

  const announceExpansion = (isExpanded: boolean, itemName: string) => {
    const action = isExpanded ? 'expanded' : 'collapsed';
    announce(`${itemName} ${action}`);
  };

  const announceDensityChange = (density: 'comfortable' | 'compact') => {
    announce(`Table density changed to ${density} mode`);
  };

  const announceColumnVisibility = (columnName: string, isVisible: boolean) => {
    const action = isVisible ? 'shown' : 'hidden';
    announce(`${columnName} column ${action}`);
  };

  return {
    announce,
    announceSelection,
    announceSorting,
    announceFiltering,
    announceExpansion,
    announceDensityChange,
    announceColumnVisibility,
  };
};

export default ScreenReaderAnnouncements;