import React, { useState, useRef, useEffect } from 'react';
import { MoonIcon, SunIcon, ComputerDesktopIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../contexts/ThemeContext';

type ThemeOption = 'light' | 'dark' | 'system';

interface ThemeToggleProps {
  showSystemOption?: boolean;
  showDropdown?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  showSystemOption = true,
  showDropdown = false
}) => {
  const { actualTheme, theme, setTheme } = useTheme();
  const [showOptions, setShowOptions] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getThemeIcon = (themeType: ThemeOption) => {
    switch (themeType) {
      case 'light':
        return <SunIcon className="theme-icon" />;
      case 'dark':
        return <MoonIcon className="theme-icon" />;
      case 'system':
        return <ComputerDesktopIcon className="theme-icon" />;
      default:
        return <SunIcon className="theme-icon" />;
    }
  };

  const getThemeLabel = (themeType: ThemeOption) => {
    switch (themeType) {
      case 'light':
        return 'Light mode';
      case 'dark':
        return 'Dark mode';
      case 'system':
        return 'System preference';
      default:
        return 'Light mode';
    }
  };

  const handleThemeChange = (newTheme: ThemeOption) => {
    if (newTheme === theme) return;

    setIsAnimating(true);
    setTimeout(() => {
      setTheme(newTheme);
      setIsAnimating(false);
      setShowOptions(false);
    }, 150);
  };

  const toggleTheme = () => {
    if (showDropdown) {
      setShowOptions(!showOptions);
      return;
    }

    // Simple toggle between light and dark
    if (!showSystemOption) {
      const newTheme = actualTheme === 'light' ? 'dark' : 'light';
      handleThemeChange(newTheme);
      return;
    }

    // Cycle through light -> dark -> system
    const themeOrder: ThemeOption[] = ['light', 'dark', 'system'];
    const currentIndex = themeOrder.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themeOrder.length;
    handleThemeChange(themeOrder[nextIndex]);
  };

  const getCurrentIcon = () => {
    if (theme === 'system') {
      return getThemeIcon(actualTheme);
    }
    return getThemeIcon(theme);
  };

  const getCurrentLabel = () => {
    return getThemeLabel(theme);
  };

  if (showDropdown) {
    return (
      <div className="theme-toggle-dropdown" ref={dropdownRef}>
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Current theme: ${getCurrentLabel()}`}
          title={getCurrentLabel()}
          aria-expanded={showOptions}
        >
          {getCurrentIcon()}
          <ChevronDownIcon className="w-3 h-3" style={{ marginLeft: '2px' }} />
        </button>

        {showOptions && (
          <div className="theme-dropdown">
            <button
              className={`theme-option ${theme === 'light' ? 'active' : ''}`}
              onClick={() => handleThemeChange('light')}
            >
              <SunIcon className="w-4 h-4" />
              Light
            </button>
            <button
              className={`theme-option ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => handleThemeChange('dark')}
            >
              <MoonIcon className="w-4 h-4" />
              Dark
            </button>
            {showSystemOption && (
              <button
                className={`theme-option ${theme === 'system' ? 'active' : ''}`}
                onClick={() => handleThemeChange('system')}
              >
                <ComputerDesktopIcon className="w-4 h-4" />
                System
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      className={`theme-toggle ${isAnimating ? 'animating' : ''}`}
      onClick={toggleTheme}
      aria-label={getCurrentLabel()}
      title={getCurrentLabel()}
    >
      <span className={`theme-icon ${isAnimating ? 'exiting' : 'entering'}`}>
        {getCurrentIcon()}
      </span>
    </button>
  );
};