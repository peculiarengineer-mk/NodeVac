import React, { useState, useEffect, useRef, useCallback } from 'react';
import { XMarkIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

export interface Tab {
  id: string;
  title: string;
  path: string;
  icon?: React.ReactNode;
  isDirty?: boolean;
  isClosable?: boolean;
}

interface TabManagerProps {
  tabs: Tab[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  onTabClose?: (tabId: string) => void;
  onTabAdd?: () => void;
  onTabReorder?: (newOrder: string[]) => void;
}

export const TabManager: React.FC<TabManagerProps> = ({
  tabs,
  activeTabId,
  onTabChange,
  onTabClose,
  onTabAdd,
  onTabReorder
}) => {
  const [draggedTab, setDraggedTab] = useState<string | null>(null);
  const [tabOrder, setTabOrder] = useState<string[]>(tabs.map(t => t.id));
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  
  const tabListRef = useRef<HTMLDivElement>(null);
  const overflowMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const newOrder = tabs.map(t => t.id);
    setTabOrder(newOrder);
  }, [tabs]);

  // Check for overflow and scroll state
  const checkOverflow = useCallback(() => {
    const tabList = tabListRef.current;
    if (!tabList) return;

    const isOverflow = tabList.scrollWidth > tabList.clientWidth;
    setIsOverflowing(isOverflow);
    setCanScrollLeft(tabList.scrollLeft > 0);
    setCanScrollRight(tabList.scrollLeft < tabList.scrollWidth - tabList.clientWidth);
  }, []);

  useEffect(() => {
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [checkOverflow, tabs]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'w') {
        e.preventDefault();
        const activeTab = tabs.find(t => t.id === activeTabId);
        if (activeTab && activeTab.isClosable !== false && onTabClose) {
          onTabClose(activeTabId);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, tabs, onTabClose]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (overflowMenuRef.current && !overflowMenuRef.current.contains(event.target as Node)) {
        setShowOverflowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDragStart = (e: React.DragEvent, tabId: string) => {
    setDraggedTab(tabId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tabId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetTabId: string) => {
    e.preventDefault();
    
    if (draggedTab && draggedTab !== targetTabId) {
      const newOrder = [...tabOrder];
      const draggedIndex = newOrder.indexOf(draggedTab);
      const targetIndex = newOrder.indexOf(targetTabId);
      
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedTab);
      
      setTabOrder(newOrder);
      onTabReorder?.(newOrder);
    }
    
    setDraggedTab(null);
  };

  const handleDragEnd = () => {
    setDraggedTab(null);
  };

  const handleTabClick = (tabId: string, e: React.MouseEvent) => {
    if (e.button === 1) { // Middle click
      e.preventDefault();
      const tab = tabs.find(t => t.id === tabId);
      if (tab && tab.isClosable !== false && onTabClose) {
        onTabClose(tabId);
      }
    } else if (e.button === 0) { // Left click
      onTabChange(tabId);
    }
  };

  const scrollTabs = (direction: 'left' | 'right') => {
    const tabList = tabListRef.current;
    if (!tabList) return;

    const scrollAmount = 200;
    const newScrollLeft = direction === 'left' 
      ? tabList.scrollLeft - scrollAmount
      : tabList.scrollLeft + scrollAmount;

    tabList.scrollTo({
      left: newScrollLeft,
      behavior: 'smooth'
    });

    // Update scroll state after animation
    setTimeout(checkOverflow, 300);
  };

  const orderedTabs = tabOrder
    .map(id => tabs.find(t => t.id === id))
    .filter(Boolean) as Tab[];

  const visibleTabs = orderedTabs.slice(0, 8); // Limit visible tabs
  const overflowTabs = orderedTabs.slice(8);

  return (
    <div className={`tab-manager ${isOverflowing ? 'overflowing' : ''}`}>
      {/* Scroll buttons */}
      {isOverflowing && canScrollLeft && (
        <button
          className="tab-scroll-button left"
          onClick={() => scrollTabs('left')}
          aria-label="Scroll tabs left"
        >
          <ChevronLeftIcon className="w-3 h-3" />
        </button>
      )}
      
      <div 
        className="tab-list" 
        ref={tabListRef}
        onScroll={checkOverflow}
      >
        {visibleTabs.map(tab => (
          <div
            key={tab.id}
            className={`tab-item ${tab.id === activeTabId ? 'active' : ''} ${
              draggedTab === tab.id ? 'dragging' : ''
            }`}
            draggable
            onDragStart={(e) => handleDragStart(e, tab.id)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, tab.id)}
            onDragEnd={handleDragEnd}
            onMouseDown={(e) => handleTabClick(tab.id, e)}
            role="tab"
            aria-selected={tab.id === activeTabId}
            tabIndex={tab.id === activeTabId ? 0 : -1}
          >
            {tab.icon && <span className="tab-icon">{tab.icon}</span>}
            <span className="tab-title">
              {tab.isDirty && <span className="dirty-indicator" title="Unsaved changes">•</span>}
              {tab.title}
            </span>
            {tab.isClosable !== false && onTabClose && (
              <button
                className="tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                aria-label={`Close ${tab.title} tab`}
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Scroll right button */}
      {isOverflowing && canScrollRight && (
        <button
          className="tab-scroll-button right"
          onClick={() => scrollTabs('right')}
          aria-label="Scroll tabs right"
        >
          <ChevronRightIcon className="w-3 h-3" />
        </button>
      )}

      {/* Overflow menu for hidden tabs */}
      {overflowTabs.length > 0 && (
        <div className="tab-overflow-menu" ref={overflowMenuRef}>
          <button
            className="tab-overflow-toggle"
            onClick={() => setShowOverflowMenu(!showOverflowMenu)}
            aria-label="Show more tabs"
          >
            <ChevronDownIcon className="w-4 h-4" />
            {overflowTabs.length > 0 && (
              <span className="tab-count-badge">{overflowTabs.length}</span>
            )}
          </button>
          
          {showOverflowMenu && (
            <div className="tab-overflow-dropdown">
              {overflowTabs.map(tab => (
                <button
                  key={tab.id}
                  className={`tab-overflow-item ${tab.id === activeTabId ? 'active' : ''}`}
                  onClick={() => {
                    onTabChange(tab.id);
                    setShowOverflowMenu(false);
                  }}
                >
                  {tab.icon && <span className="tab-icon">{tab.icon}</span>}
                  <span className="flex-1 text-left">
                    {tab.isDirty && <span className="dirty-indicator">•</span>}
                    {tab.title}
                  </span>
                  {tab.isClosable !== false && onTabClose && (
                    <button
                      className="tab-close"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTabClose(tab.id);
                      }}
                      aria-label={`Close ${tab.title} tab`}
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Add tab button */}
      {onTabAdd && (
        <button 
          className="tab-add" 
          onClick={onTabAdd} 
          aria-label="Add new tab"
          title="Add new tab"
        >
          +
        </button>
      )}
    </div>
  );
};