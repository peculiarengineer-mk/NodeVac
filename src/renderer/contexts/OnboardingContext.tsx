import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  component?: React.ComponentType<any>;
  target?: string; // CSS selector for highlighting
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  action?: () => void;
  canSkip?: boolean;
  validation?: () => boolean | Promise<boolean>;
}

interface OnboardingTour {
  id: string;
  name: string;
  description: string;
  steps: OnboardingStep[];
  completedAt?: string;
  skippedAt?: string;
}

interface OnboardingContextType {
  isFirstRun: boolean;
  isOnboardingActive: boolean;
  currentTour: OnboardingTour | null;
  currentStepIndex: number;
  currentStep: OnboardingStep | null;
  completedTours: string[];
  preferences: OnboardingPreferences;
  
  // Actions
  startOnboarding: (tourId?: string) => void;
  nextStep: () => void;
  previousStep: () => void;
  skipStep: () => void;
  skipTour: () => void;
  completeTour: () => void;
  resetOnboarding: () => void;
  setPreferences: (prefs: Partial<OnboardingPreferences>) => void;
  markFirstRunComplete: () => void;
  
  // Tour management
  registerTour: (tour: OnboardingTour) => void;
  getTour: (tourId: string) => OnboardingTour | undefined;
  getAllTours: () => OnboardingTour[];
  isTourCompleted: (tourId: string) => boolean;
}

interface OnboardingPreferences {
  showTips: boolean;
  showWelcomeOnStartup: boolean;
  autoStartTours: boolean;
  skipCompletedSteps: boolean;
}

const defaultPreferences: OnboardingPreferences = {
  showTips: true,
  showWelcomeOnStartup: true,
  autoStartTours: true,
  skipCompletedSteps: false
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used within OnboardingProvider');
  }
  return context;
};

interface OnboardingProviderProps {
  children: React.ReactNode;
}

export const OnboardingProvider: React.FC<OnboardingProviderProps> = ({ children }) => {
  const [isFirstRun, setIsFirstRun] = useState<boolean>(() => {
    const firstRunComplete = localStorage.getItem('onboarding-first-run-complete');
    return !firstRunComplete;
  });

  const [tours, setTours] = useState<OnboardingTour[]>([]);
  const [currentTour, setCurrentTour] = useState<OnboardingTour | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isOnboardingActive, setIsOnboardingActive] = useState(false);
  const [completedTours, setCompletedTours] = useState<string[]>(() => {
    const saved = localStorage.getItem('onboarding-completed-tours');
    return saved ? JSON.parse(saved) : [];
  });

  const [preferences, setPreferencesState] = useState<OnboardingPreferences>(() => {
    const saved = localStorage.getItem('onboarding-preferences');
    return saved ? { ...defaultPreferences, ...JSON.parse(saved) } : defaultPreferences;
  });

  const currentStep = currentTour?.steps[currentStepIndex] || null;

  // Save preferences
  useEffect(() => {
    localStorage.setItem('onboarding-preferences', JSON.stringify(preferences));
  }, [preferences]);

  // Save completed tours
  useEffect(() => {
    localStorage.setItem('onboarding-completed-tours', JSON.stringify(completedTours));
  }, [completedTours]);

  const registerTour = useCallback((tour: OnboardingTour) => {
    setTours(prev => {
      const existing = prev.findIndex(t => t.id === tour.id);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = tour;
        return updated;
      }
      return [...prev, tour];
    });
  }, []);

  const getTour = useCallback((tourId: string) => {
    return tours.find(t => t.id === tourId);
  }, [tours]);

  const getAllTours = useCallback(() => {
    return tours;
  }, [tours]);

  const isTourCompleted = useCallback((tourId: string) => {
    return completedTours.includes(tourId);
  }, [completedTours]);

  const startOnboarding = useCallback((tourId?: string) => {
    const tour = tourId ? getTour(tourId) : tours[0];
    if (tour) {
      setCurrentTour(tour);
      setCurrentStepIndex(0);
      setIsOnboardingActive(true);
      
      // Execute action for first step if exists
      if (tour.steps[0]?.action) {
        tour.steps[0].action();
      }
    }
  }, [tours, getTour]);

  const nextStep = useCallback(async () => {
    if (!currentTour) return;

    // Validate current step if validation exists
    if (currentStep?.validation) {
      const isValid = await currentStep.validation();
      if (!isValid) {
        return;
      }
    }

    const nextIndex = currentStepIndex + 1;
    if (nextIndex < currentTour.steps.length) {
      setCurrentStepIndex(nextIndex);
      
      // Execute action for next step if exists
      if (currentTour.steps[nextIndex]?.action) {
        currentTour.steps[nextIndex].action();
      }
    } else {
      completeTour();
    }
  }, [currentTour, currentStepIndex, currentStep]);

  const previousStep = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      
      // Execute action for previous step if exists
      if (currentTour?.steps[currentStepIndex - 1]?.action) {
        currentTour.steps[currentStepIndex - 1].action();
      }
    }
  }, [currentStepIndex, currentTour]);

  const skipStep = useCallback(() => {
    if (currentStep?.canSkip !== false) {
      nextStep();
    }
  }, [currentStep, nextStep]);

  const skipTour = useCallback(() => {
    if (currentTour) {
      const updatedTour = {
        ...currentTour,
        skippedAt: new Date().toISOString()
      };
      
      // Update tour in tours list
      setTours(prev => prev.map(t => t.id === updatedTour.id ? updatedTour : t));
      
      // Save skip state
      const skippedTours = JSON.parse(localStorage.getItem('onboarding-skipped-tours') || '[]');
      if (!skippedTours.includes(currentTour.id)) {
        skippedTours.push(currentTour.id);
        localStorage.setItem('onboarding-skipped-tours', JSON.stringify(skippedTours));
      }
    }
    
    setCurrentTour(null);
    setCurrentStepIndex(0);
    setIsOnboardingActive(false);
  }, [currentTour]);

  const completeTour = useCallback(() => {
    if (currentTour) {
      const updatedTour = {
        ...currentTour,
        completedAt: new Date().toISOString()
      };
      
      // Update tour in tours list
      setTours(prev => prev.map(t => t.id === updatedTour.id ? updatedTour : t));
      
      // Add to completed tours
      setCompletedTours(prev => {
        if (!prev.includes(currentTour.id)) {
          return [...prev, currentTour.id];
        }
        return prev;
      });
    }
    
    setCurrentTour(null);
    setCurrentStepIndex(0);
    setIsOnboardingActive(false);
  }, [currentTour]);

  const resetOnboarding = useCallback(() => {
    setCompletedTours([]);
    localStorage.removeItem('onboarding-completed-tours');
    localStorage.removeItem('onboarding-skipped-tours');
    localStorage.removeItem('onboarding-first-run-complete');
    setIsFirstRun(true);
    setCurrentTour(null);
    setCurrentStepIndex(0);
    setIsOnboardingActive(false);
  }, []);

  const setPreferences = useCallback((prefs: Partial<OnboardingPreferences>) => {
    setPreferencesState(prev => ({ ...prev, ...prefs }));
  }, []);

  const markFirstRunComplete = useCallback(() => {
    localStorage.setItem('onboarding-first-run-complete', 'true');
    setIsFirstRun(false);
  }, []);

  // Register default tours
  useEffect(() => {
    const welcomeTour: OnboardingTour = {
      id: 'welcome',
      name: 'Welcome to NodeVac',
      description: 'Get started with NodeVac and learn the basics',
      steps: [
        {
          id: 'welcome-intro',
          title: 'Welcome to NodeVac!',
          description: 'NodeVac helps you find and clean up node_modules folders to free up disk space. Let\'s take a quick tour to get you started.',
          position: 'center',
          canSkip: true
        },
        {
          id: 'welcome-sidebar',
          title: 'Navigation Sidebar',
          description: 'Use the sidebar to navigate between different sections of the app. You can collapse it for more space.',
          target: '.sidebar',
          position: 'right',
          canSkip: true
        },
        {
          id: 'welcome-scanner',
          title: 'File Scanner',
          description: 'The Scanner helps you find node_modules folders in your system. You can filter by size, date, and project type.',
          target: '[href="/scanner"]',
          position: 'right',
          canSkip: true
        },
        {
          id: 'welcome-deletion',
          title: 'Safe Deletion',
          description: 'The Deletion section lets you safely remove folders with options to backup or move to trash first.',
          target: '[href="/deletion"]',
          position: 'right',
          canSkip: true
        },
        {
          id: 'welcome-settings',
          title: 'Customize Your Experience',
          description: 'Visit Settings to customize themes, configure scan preferences, and manage your data.',
          target: '[href="/settings"]',
          position: 'right',
          canSkip: true
        },
        {
          id: 'welcome-complete',
          title: 'You\'re All Set!',
          description: 'You\'re ready to start using NodeVac. Press Cmd/Ctrl+K anytime to open the command palette for quick actions.',
          position: 'center',
          canSkip: false
        }
      ]
    };

    const scannerTour: OnboardingTour = {
      id: 'scanner',
      name: 'Scanner Tutorial',
      description: 'Learn how to use the scanner effectively',
      steps: [
        {
          id: 'scanner-path',
          title: 'Select a Path',
          description: 'Choose a directory to scan. You can type a path or use the browse button.',
          target: 'input[placeholder*="path"]',
          position: 'bottom',
          canSkip: true
        },
        {
          id: 'scanner-filters',
          title: 'Apply Filters',
          description: 'Use filters to narrow down results by size, date, or project type.',
          target: '.filters-panel',
          position: 'right',
          canSkip: true
        },
        {
          id: 'scanner-start',
          title: 'Start Scanning',
          description: 'Click the Start Scan button or press Enter to begin scanning.',
          target: '[data-action="start-scan"]',
          position: 'bottom',
          canSkip: true
        },
        {
          id: 'scanner-results',
          title: 'Review Results',
          description: 'Results appear in a sortable table. Click on headers to sort, and use checkboxes to select items.',
          target: '.results-table',
          position: 'top',
          canSkip: true
        }
      ]
    };

    registerTour(welcomeTour);
    registerTour(scannerTour);
  }, [registerTour]);

  const value: OnboardingContextType = {
    isFirstRun,
    isOnboardingActive,
    currentTour,
    currentStepIndex,
    currentStep,
    completedTours,
    preferences,
    startOnboarding,
    nextStep,
    previousStep,
    skipStep,
    skipTour,
    completeTour,
    resetOnboarding,
    setPreferences,
    markFirstRunComplete,
    registerTour,
    getTour,
    getAllTours,
    isTourCompleted
  };

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
};