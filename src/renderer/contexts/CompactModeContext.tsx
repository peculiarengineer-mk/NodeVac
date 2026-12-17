import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

type DensityLevel = 'comfortable' | 'compact' | 'spacious';

interface CompactModeSettings {
  density: DensityLevel;
  reducedAnimations: boolean;
  condensedHeaders: boolean;
  minimalBorders: boolean;
  compactFonts: boolean;
  hideDescriptions: boolean;
}

interface CompactModeContextType {
  isCompactMode: boolean;
  density: DensityLevel;
  settings: CompactModeSettings;
  toggleCompactMode: () => void;
  setCompactMode: (enabled: boolean) => void;
  setDensity: (density: DensityLevel) => void;
  updateSettings: (settings: Partial<CompactModeSettings>) => void;
  resetSettings: () => void;
}

const defaultSettings: CompactModeSettings = {
  density: 'comfortable',
  reducedAnimations: false,
  condensedHeaders: false,
  minimalBorders: false,
  compactFonts: false,
  hideDescriptions: false
};

const compactSettings: CompactModeSettings = {
  density: 'compact',
  reducedAnimations: true,
  condensedHeaders: true,
  minimalBorders: true,
  compactFonts: true,
  hideDescriptions: true
};

const CompactModeContext = createContext<CompactModeContextType | undefined>(undefined);

export const useCompactMode = () => {
  const context = useContext(CompactModeContext);
  if (!context) {
    throw new Error('useCompactMode must be used within CompactModeProvider');
  }
  return context;
};

interface CompactModeProviderProps {
  children: React.ReactNode;
}

export const CompactModeProvider: React.FC<CompactModeProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<CompactModeSettings>(() => {
    const saved = localStorage.getItem('compact-mode-settings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return defaultSettings;
      }
    }
    return defaultSettings;
  });

  const isCompactMode = settings.density === 'compact';

  // Apply CSS classes to document root
  useEffect(() => {
    const root = document.documentElement;
    
    // Density classes
    root.classList.remove('density-comfortable', 'density-compact', 'density-spacious');
    root.classList.add(`density-${settings.density}`);
    
    // Feature classes
    root.classList.toggle('reduced-animations', settings.reducedAnimations);
    root.classList.toggle('condensed-headers', settings.condensedHeaders);
    root.classList.toggle('minimal-borders', settings.minimalBorders);
    root.classList.toggle('compact-fonts', settings.compactFonts);
    root.classList.toggle('hide-descriptions', settings.hideDescriptions);
    
    // Main compact mode class
    root.classList.toggle('compact-mode', isCompactMode);
    
    // Set CSS variables for spacing
    if (settings.density === 'compact') {
      root.style.setProperty('--spacing-multiplier', '0.75');
      root.style.setProperty('--padding-multiplier', '0.75');
      root.style.setProperty('--font-size-multiplier', '0.9');
    } else if (settings.density === 'spacious') {
      root.style.setProperty('--spacing-multiplier', '1.25');
      root.style.setProperty('--padding-multiplier', '1.25');
      root.style.setProperty('--font-size-multiplier', '1.1');
    } else {
      root.style.setProperty('--spacing-multiplier', '1');
      root.style.setProperty('--padding-multiplier', '1');
      root.style.setProperty('--font-size-multiplier', '1');
    }
  }, [settings, isCompactMode]);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('compact-mode-settings', JSON.stringify(settings));
  }, [settings]);

  const toggleCompactMode = useCallback(() => {
    setSettings(prev => {
      if (prev.density === 'compact') {
        return defaultSettings;
      } else {
        return compactSettings;
      }
    });
  }, []);

  const setCompactMode = useCallback((enabled: boolean) => {
    setSettings(enabled ? compactSettings : defaultSettings);
  }, []);

  const setDensity = useCallback((density: DensityLevel) => {
    setSettings(prev => ({
      ...prev,
      density,
      // Auto-adjust related settings based on density
      reducedAnimations: density === 'compact',
      condensedHeaders: density === 'compact',
      minimalBorders: density === 'compact',
      compactFonts: density === 'compact',
      hideDescriptions: density === 'compact'
    }));
  }, []);

  const updateSettings = useCallback((newSettings: Partial<CompactModeSettings>) => {
    setSettings(prev => ({
      ...prev,
      ...newSettings
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(defaultSettings);
  }, []);

  const value: CompactModeContextType = {
    isCompactMode,
    density: settings.density,
    settings,
    toggleCompactMode,
    setCompactMode,
    setDensity,
    updateSettings,
    resetSettings
  };

  return (
    <CompactModeContext.Provider value={value}>
      {children}
    </CompactModeContext.Provider>
  );
};