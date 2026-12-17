import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOnboarding } from '../contexts/OnboardingContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  SparklesIcon,
  FolderOpenIcon,
  ShieldCheckIcon,
  CogIcon,
  RocketLaunchIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon
} from '@heroicons/react/24/outline';

interface WelcomeProps {
  onComplete?: () => void;
}

const Welcome: React.FC<WelcomeProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const { markFirstRunComplete, startOnboarding, setPreferences } = useOnboarding();
  const { theme, setTheme } = useTheme();
  const [currentStep, setCurrentStep] = useState(0);
  const [setupChoices, setSetupChoices] = useState({
    scanPath: '',
    theme: theme,
    enableTips: true,
    autoBackup: true,
    deleteMethod: 'trash' as 'trash' | 'permanent'
  });

  const steps = [
    {
      id: 'intro',
      title: 'Welcome to NodeVac',
      icon: SparklesIcon,
      content: 'WelcomeIntro'
    },
    {
      id: 'setup',
      title: 'Quick Setup',
      icon: CogIcon,
      content: 'QuickSetup'
    },
    {
      id: 'safety',
      title: 'Safety First',
      icon: ShieldCheckIcon,
      content: 'SafetySettings'
    },
    {
      id: 'ready',
      title: 'Ready to Go!',
      icon: RocketLaunchIcon,
      content: 'ReadyToStart'
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    // Save preferences
    setPreferences({
      showTips: setupChoices.enableTips,
      showWelcomeOnStartup: false,
      autoStartTours: setupChoices.enableTips
    });

    // Apply theme
    if (setupChoices.theme !== theme) {
      setTheme(setupChoices.theme);
    }

    // Mark first run as complete
    markFirstRunComplete();

    // Start the main tour if tips are enabled
    if (setupChoices.enableTips) {
      setTimeout(() => {
        startOnboarding('welcome');
      }, 500);
    }

    // Navigate to scanner or call complete callback
    if (onComplete) {
      onComplete();
    } else {
      navigate('/scanner');
    }
  };

  const handleSkip = () => {
    markFirstRunComplete();
    if (onComplete) {
      onComplete();
    } else {
      navigate('/dashboard');
    }
  };

  const renderStepContent = () => {
    switch (steps[currentStep].content) {
      case 'WelcomeIntro':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <SparklesIcon className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                Welcome to NodeVac
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                The smart way to clean up node_modules folders and reclaim your disk space
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              <div className="text-center p-4">
                <div className="w-12 h-12 mx-auto mb-3 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <FolderOpenIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Smart Scanning</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Find all node_modules folders quickly and efficiently
                </p>
              </div>
              
              <div className="text-center p-4">
                <div className="w-12 h-12 mx-auto mb-3 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                  <ShieldCheckIcon className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Safe Deletion</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Multiple safety options including trash and backups
                </p>
              </div>
              
              <div className="text-center p-4">
                <div className="w-12 h-12 mx-auto mb-3 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                  <ComputerDesktopIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Space Recovery</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Reclaim gigabytes of valuable disk space
                </p>
              </div>
            </div>

            <div className="text-center text-sm text-gray-500 dark:text-gray-400">
              This quick setup will help you get started in just a few steps
            </div>
          </div>
        );

      case 'QuickSetup':
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Quick Setup
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Let's configure a few things to get you started
              </p>
            </div>

            <div className="space-y-4 max-w-md mx-auto">
              {/* Default Scan Path */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Default Scan Path (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., /Users/username/projects"
                  value={setupChoices.scanPath}
                  onChange={(e) => setSetupChoices({ ...setupChoices, scanPath: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  You can always change this later or scan different paths
                </p>
              </div>

              {/* Theme Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Choose Your Theme
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setSetupChoices({ ...setupChoices, theme: 'light' })}
                    className={`
                      p-3 rounded-lg border-2 transition-all
                      ${setupChoices.theme === 'light' 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' 
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'}
                    `}
                  >
                    <SunIcon className="w-6 h-6 mx-auto mb-1 text-yellow-500" />
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Light</span>
                  </button>
                  
                  <button
                    onClick={() => setSetupChoices({ ...setupChoices, theme: 'dark' })}
                    className={`
                      p-3 rounded-lg border-2 transition-all
                      ${setupChoices.theme === 'dark' 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' 
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'}
                    `}
                  >
                    <MoonIcon className="w-6 h-6 mx-auto mb-1 text-blue-500" />
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Dark</span>
                  </button>
                  
                  <button
                    onClick={() => setSetupChoices({ ...setupChoices, theme: 'system' })}
                    className={`
                      p-3 rounded-lg border-2 transition-all
                      ${setupChoices.theme === 'system' 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' 
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'}
                    `}
                  >
                    <ComputerDesktopIcon className="w-6 h-6 mx-auto mb-1 text-gray-500" />
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">System</span>
                  </button>
                </div>
              </div>

              {/* Enable Tips */}
              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={setupChoices.enableTips}
                    onChange={(e) => setSetupChoices({ ...setupChoices, enableTips: e.target.checked })}
                    className="mr-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Show helpful tips and tutorials
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Get guided tours and contextual help as you explore
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>
        );

      case 'SafetySettings':
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                <ShieldCheckIcon className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Safety First
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Configure how NodeVac handles file deletion
              </p>
            </div>

            <div className="space-y-4 max-w-md mx-auto">
              {/* Deletion Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Preferred Deletion Method
                </label>
                <div className="space-y-2">
                  <label className="flex items-start p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
                    <input
                      type="radio"
                      value="trash"
                      checked={setupChoices.deleteMethod === 'trash'}
                      onChange={(e) => setSetupChoices({ ...setupChoices, deleteMethod: 'trash' })}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        Move to Trash (Recommended)
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Files can be recovered from your system trash
                      </div>
                    </div>
                  </label>
                  
                  <label className="flex items-start p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer">
                    <input
                      type="radio"
                      value="permanent"
                      checked={setupChoices.deleteMethod === 'permanent'}
                      onChange={(e) => setSetupChoices({ ...setupChoices, deleteMethod: 'permanent' })}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        Permanent Delete
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Files are permanently removed (use with caution)
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Auto Backup */}
              <div>
                <label className="flex items-center p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                  <input
                    type="checkbox"
                    checked={setupChoices.autoBackup}
                    onChange={(e) => setSetupChoices({ ...setupChoices, autoBackup: e.target.checked })}
                    className="mr-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Create automatic backups
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Save package.json files before deletion for easy restoration
                    </p>
                  </div>
                </label>
              </div>

              {/* Safety Notice */}
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v4a1 1 0 102 0V7zm-1 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      NodeVac will always ask for confirmation before deleting any files.
                      You can review and deselect items before deletion.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'ReadyToStart':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center animate-pulse">
                <CheckCircleIcon className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                You're All Set!
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                NodeVac is configured and ready to help you clean up your system
              </p>
            </div>

            <div className="max-w-lg mx-auto space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Your Configuration
                </h3>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <li className="flex items-center">
                    <CheckCircleIcon className="w-4 h-4 mr-2 text-green-500" />
                    Theme: <span className="ml-1 font-medium">{setupChoices.theme}</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircleIcon className="w-4 h-4 mr-2 text-green-500" />
                    Deletion: <span className="ml-1 font-medium">Move to {setupChoices.deleteMethod === 'trash' ? 'Trash' : 'Permanent'}</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircleIcon className="w-4 h-4 mr-2 text-green-500" />
                    Auto Backup: <span className="ml-1 font-medium">{setupChoices.autoBackup ? 'Enabled' : 'Disabled'}</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircleIcon className="w-4 h-4 mr-2 text-green-500" />
                    Help Tips: <span className="ml-1 font-medium">{setupChoices.enableTips ? 'Enabled' : 'Disabled'}</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                  Quick Tips
                </h3>
                <ul className="space-y-1 text-sm text-blue-700 dark:text-blue-300">
                  <li>• Press <kbd className="px-2 py-0.5 bg-blue-100 dark:bg-blue-800 rounded text-xs">Cmd/Ctrl+K</kbd> to open the command palette</li>
                  <li>• Use <kbd className="px-2 py-0.5 bg-blue-100 dark:bg-blue-800 rounded text-xs">Cmd/Ctrl+/</kbd> to view keyboard shortcuts</li>
                  <li>• Start with scanning your home or projects directory</li>
                </ul>
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Click "Get Started" to begin scanning for node_modules folders
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-gray-900 overflow-y-auto">
      <div className="min-h-screen flex flex-col">
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-800 h-1">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-300"
            style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-2xl">
            {renderStepContent()}
          </div>
        </div>

        {/* Actions */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-6">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <button
              onClick={handleSkip}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Skip Setup
            </button>

            <div className="flex items-center space-x-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`
                    w-2 h-2 rounded-full transition-all
                    ${index === currentStep 
                      ? 'w-8 bg-blue-600' 
                      : index < currentStep 
                        ? 'bg-blue-600' 
                        : 'bg-gray-300 dark:bg-gray-600'}
                  `}
                />
              ))}
            </div>

            <div className="flex items-center space-x-3">
              {currentStep > 0 && (
                <button
                  onClick={handlePrevious}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                >
                  Previous
                </button>
              )}
              
              <button
                onClick={handleNext}
                className="
                  inline-flex items-center px-6 py-2
                  bg-blue-600 hover:bg-blue-700
                  text-white font-medium rounded-lg
                  transition-colors
                "
              >
                {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
                <ArrowRightIcon className="w-4 h-4 ml-2" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Welcome;