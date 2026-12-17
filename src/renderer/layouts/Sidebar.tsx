import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  HomeIcon, 
  MagnifyingGlassIcon, 
  TrashIcon, 
  ServerIcon, 
  Cog6ToothIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Bars3Icon
} from '@heroicons/react/24/outline';
import { useKeyboardShortcuts as useNewKeyboardShortcuts } from '../contexts/KeyboardShortcutsContext';
import Tooltip from '../components/Tooltip';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  path: string;
  badge?: number;
  badgeType?: 'default' | 'warning' | 'success' | 'info';
  badgePulse?: boolean;
  hasActivity?: boolean;
  description?: string;
  shortcut?: string;
}

interface SidebarProps {
  onCollapseChange?: (collapsed: boolean) => void;
  isCollapsed?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCollapseChange, isCollapsed: externalCollapsed }) => {
  const [internalCollapsed, setInternalCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved ? JSON.parse(saved) : false;
  });
  
  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [announceText, setAnnounceText] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const navRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const sidebarRef = useRef<HTMLElement>(null);
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  const navItems: NavItem[] = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: HomeIcon, 
      path: '/dashboard',
      description: 'Overview and statistics',
      shortcut: isMac ? '⌘1' : 'Ctrl+1'
    },
    { 
      id: 'scanner', 
      label: 'Scanner', 
      icon: MagnifyingGlassIcon, 
      path: '/scanner',
      description: 'Scan for node_modules folders',
      shortcut: isMac ? '⌘2' : 'Ctrl+2'
    },
    { 
      id: 'deletion', 
      label: 'Deletion', 
      icon: TrashIcon, 
      path: '/deletion',
      description: 'Manage and delete files safely',
      shortcut: isMac ? '⌘3' : 'Ctrl+3'
    },
    { 
      id: 'persistence', 
      label: 'Persistence', 
      icon: ServerIcon, 
      path: '/persistence',
      description: 'Data storage and backups',
      shortcut: isMac ? '⌘4' : 'Ctrl+4'
    },
    { 
      id: 'settings', 
      label: 'Settings', 
      icon: Cog6ToothIcon, 
      path: '/settings',
      description: 'Application preferences',
      shortcut: isMac ? '⌘5' : 'Ctrl+5'
    }
  ];

  // Handle collapse toggle
  const toggleCollapse = useCallback(() => {
    const newCollapsed = !isCollapsed;
    if (externalCollapsed === undefined) {
      setInternalCollapsed(newCollapsed);
      localStorage.setItem('sidebar-collapsed', JSON.stringify(newCollapsed));
    }
    onCollapseChange?.(newCollapsed);
    
    // Announce state change
    setAnnounceText(`Sidebar ${newCollapsed ? 'collapsed' : 'expanded'}`);
    setTimeout(() => setAnnounceText(''), 1000);
  }, [isCollapsed, onCollapseChange, externalCollapsed]);

  // Navigate to item by index
  const navigateToItem = useCallback((index: number) => {
    if (index >= 0 && index < navItems.length) {
      const item = navItems[index];
      navigate(item.path);
    }
  }, [navItems, navigate]);

  // Don't register navigation shortcuts here since they're handled globally
  // Only register the legacy shortcut focus behavior for backward compatibility
  const { registerShortcut, unregisterShortcut } = useNewKeyboardShortcuts();

  useEffect(() => {
    const searchShortcut = {
      id: 'sidebar.focus-search-legacy',
      key: '/',
      action: () => {
        // Focus search/filter if available
        const searchInput = document.querySelector('input[type="search"], input[placeholder*="search"], input[placeholder*="filter"]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      },
      description: 'Focus search (legacy)',
      category: 'Navigation',
      priority: 60
    };

    registerShortcut(searchShortcut);
    return () => unregisterShortcut('sidebar.focus-search-legacy');
  }, [registerShortcut, unregisterShortcut]);

  // Handle keyboard navigation within sidebar
  useEffect(() => {
    const handleSidebarKeyDown = (event: KeyboardEvent) => {
      if (!sidebarRef.current?.contains(event.target as Node)) return;

      const currentIndex = focusedIndex;
      let newIndex = currentIndex;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          newIndex = Math.min(currentIndex + 1, navItems.length - 1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          newIndex = Math.max(currentIndex - 1, 0);
          break;
        case 'Home':
          event.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          event.preventDefault();
          newIndex = navItems.length - 1;
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (currentIndex >= 0) {
            navigateToItem(currentIndex);
          }
          break;
        case 'Escape':
          event.preventDefault();
          setFocusedIndex(-1);
          sidebarRef.current?.blur();
          break;
      }

      if (newIndex !== currentIndex) {
        setFocusedIndex(newIndex);
        navRefs.current[newIndex]?.focus();
      }
    };

    document.addEventListener('keydown', handleSidebarKeyDown);
    return () => document.removeEventListener('keydown', handleSidebarKeyDown);
  }, [focusedIndex, navigateToItem, navItems.length]);

  // Update focused index based on current location
  useEffect(() => {
    const activeIndex = navItems.findIndex(item => location.pathname.startsWith(item.path));
    if (activeIndex !== -1) {
      setFocusedIndex(activeIndex);
    }
  }, [location.pathname, navItems]);

  // Sync external collapse state changes
  useEffect(() => {
    if (externalCollapsed !== undefined && externalCollapsed !== internalCollapsed) {
      setInternalCollapsed(externalCollapsed);
      localStorage.setItem('sidebar-collapsed', JSON.stringify(externalCollapsed));
    }
  }, [externalCollapsed, internalCollapsed]);

  const renderNavItem = (item: NavItem, index: number) => {
    const Icon = item.icon;
    const isActive = location.pathname.startsWith(item.path);
    const isFocused = focusedIndex === index;
    
    const navLink = (
      <NavLink
        key={item.id}
        to={item.path}
        ref={el => navRefs.current[index] = el}
        className={`nav-link ${
          isActive ? 'active' : ''
        } ${
          isFocused ? 'focused' : ''
        } ${
          isCollapsed ? 'collapsed' : ''
        }`}
        aria-current={isActive ? 'page' : undefined}
        aria-describedby={isCollapsed ? `tooltip-${item.id}` : undefined}
        tabIndex={isFocused ? 0 : -1}
        onFocus={() => setFocusedIndex(index)}
        onBlur={() => setFocusedIndex(-1)}
      >
        <Icon className="nav-icon" aria-hidden="true" />
        {!isCollapsed && (
          <>
            <span className="nav-label">{item.label}</span>
            {item.badge && (
              <span 
                className={`nav-badge ${item.badgeType || 'default'} ${item.badgePulse ? 'pulse' : ''}`}
                aria-label={`${item.badge} notifications`}
              >
                {item.badge}
              </span>
            )}
            {item.hasActivity && !item.badge && (
              <div 
                className="nav-activity-indicator"
                aria-label="Activity in progress"
              />
            )}
          </>
        )}
        {isCollapsed && (
          <>
            <span className="sr-only">{item.label}</span>
            {item.badge && (
              <span 
                className={`nav-badge ${item.badgeType || 'default'} ${item.badgePulse ? 'pulse' : ''}`}
                aria-label={`${item.badge} notifications`}
              >
                {item.badge}
              </span>
            )}
            {item.hasActivity && !item.badge && (
              <div 
                className="nav-activity-indicator"
                aria-label="Activity in progress"
              />
            )}
          </>
        )}
      </NavLink>
    );

    if (isCollapsed) {
      return (
        <Tooltip
          key={item.id}
          content={`${item.label}${item.description ? ` - ${item.description}` : ''}${item.shortcut ? ` (${item.shortcut})` : ''}`}
          position="right"
          delay={500}
        >
          {navLink}
        </Tooltip>
      );
    }

    return navLink;
  };

  return (
    <aside 
      ref={sidebarRef}
      className={`sidebar ${isCollapsed ? 'collapsed' : 'expanded'}`}
      aria-label="Main navigation"
      aria-expanded={!isCollapsed}
    >
      {/* Skip navigation link */}
      <a 
        href="#main-content" 
        className="skip-nav-link"
        onFocus={() => setFocusedIndex(-1)}
      >
        Skip to main content
      </a>

      <div className="sidebar-header">
        <div className={`sidebar-logo ${isCollapsed ? 'collapsed' : ''}`}>
          <span className="logo-icon" aria-hidden="true">🧹</span>
          {!isCollapsed && (
            <span className="logo-text">NodeVac</span>
          )}
        </div>
        
        <button
          className="sidebar-toggle"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isCollapsed}
          title={`${isCollapsed ? 'Expand' : 'Collapse'} sidebar (${isMac ? '⌘B' : 'Ctrl+B'})`}
        >
          {isCollapsed ? (
            <ChevronRightIcon className="toggle-icon" aria-hidden="true" />
          ) : (
            <ChevronLeftIcon className="toggle-icon" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="sidebar-nav" role="navigation" aria-label="Main navigation">
        {navItems.map((item, index) => renderNavItem(item, index))}
      </nav>

      {/* Screen reader announcements */}
      <div 
        className="sr-only" 
        aria-live="polite" 
        aria-atomic="true"
      >
        {announceText}
      </div>
    </aside>
  );
};