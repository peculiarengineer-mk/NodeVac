import { useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
  preventDefault?: boolean;
}

export const useKeyboardNavigation = (shortcuts: KeyboardShortcut[] = []) => {
  const navigate = useNavigate();
  const shortcutsRef = useRef<KeyboardShortcut[]>(shortcuts);
  shortcutsRef.current = shortcuts;

  // Default global shortcuts
  const defaultShortcuts: KeyboardShortcut[] = useMemo(() => [
    {
      key: '/',
      action: () => {
        // Focus search/filter input if available
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      },
      description: 'Focus search',
      preventDefault: true,
    },
    {
      key: '?',
      action: () => {
        // Show keyboard shortcuts help
        console.log('Show keyboard shortcuts help');
      },
      description: 'Show keyboard shortcuts',
      preventDefault: true,
    },
    {
      key: 'g',
      action: () => {
        // Go to scanner (home)
        navigate('/scanner');
      },
      description: 'Go to scanner',
      preventDefault: true,
    },
    {
      key: 's',
      action: () => {
        // Go to settings
        navigate('/settings');
      },
      description: 'Go to settings',
      preventDefault: true,
    },
    {
      key: 'Escape',
      action: () => {
        // Close any open modals or dropdowns
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && activeElement.blur) {
          activeElement.blur();
        }
        
        // Dispatch custom escape event
        window.dispatchEvent(new CustomEvent('keyboardEscape'));
      },
      description: 'Close modal/dropdown',
    },
  ], [navigate]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Don't trigger shortcuts when user is typing in an input
    const target = event.target as HTMLElement | null;
    const isInputActive = Boolean(
      target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        target.contentEditable === 'true'
      )
    );

    // Allow escape key even in inputs
    if (isInputActive && event.key !== 'Escape') {
      return;
    }

    const isDialogOpen = Boolean(document.querySelector('[role="dialog"]'));
    const allShortcuts = [...defaultShortcuts, ...shortcutsRef.current];

    for (const shortcut of allShortcuts) {
      const isBareShortcut = !shortcut.ctrlKey && !shortcut.metaKey && !shortcut.altKey;
      if (isDialogOpen && isBareShortcut && shortcut.key !== 'Escape') {
        continue;
      }

      const shiftMatches =
        shortcut.key === '?'
          ? true
          : !!event.shiftKey === !!shortcut.shiftKey;

      const matches =
        event.key.toLowerCase() === shortcut.key.toLowerCase() &&
        !!event.ctrlKey === !!shortcut.ctrlKey &&
        !!event.metaKey === !!shortcut.metaKey &&
        shiftMatches &&
        !!event.altKey === !!shortcut.altKey;

      if (matches) {
        if (shortcut.preventDefault !== false) {
          event.preventDefault();
        }
        shortcut.action();
        break;
      }
    }
  }, [defaultShortcuts]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return {
    shortcuts: [...defaultShortcuts, ...shortcuts],
  };
};

// Hook for focus management
export const useFocusManagement = () => {
  const trapFocus = useCallback((container: HTMLElement) => {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleTabKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      
      if (event.shiftKey) {
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement?.focus();
        }
      }
    };

    container.addEventListener('keydown', handleTabKey);
    
    // Focus first element
    firstElement?.focus();
    
    return () => {
      container.removeEventListener('keydown', handleTabKey);
    };
  }, []);

  const restoreFocus = useCallback((previousActiveElement: Element | null) => {
    if (previousActiveElement && 'focus' in previousActiveElement) {
      (previousActiveElement as HTMLElement).focus();
    }
  }, []);

  return {
    trapFocus,
    restoreFocus,
  };
};

// Hook for accessible announcements
export const useAnnouncements = () => {
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.style.position = 'absolute';
    announcement.style.left = '-10000px';
    announcement.style.width = '1px';
    announcement.style.height = '1px';
    announcement.style.overflow = 'hidden';
    
    document.body.appendChild(announcement);
    
    // Small delay to ensure screen readers pick up the announcement
    setTimeout(() => {
      announcement.textContent = message;
      
      // Remove after announcement
      setTimeout(() => {
        if (announcement.parentNode) {
          announcement.parentNode.removeChild(announcement);
        }
      }, 1000);
    }, 100);
  }, []);

  return { announce };
};