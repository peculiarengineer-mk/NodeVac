import React, { useEffect, useRef, useState } from 'react';
import { useOnboarding } from '../contexts/OnboardingContext';
import { 
  XMarkIcon, 
  ArrowLeftIcon, 
  ArrowRightIcon,
  CheckIcon 
} from '@heroicons/react/24/outline';

const OnboardingOverlay: React.FC = () => {
  const {
    isOnboardingActive,
    currentStep,
    currentTour,
    currentStepIndex,
    nextStep,
    previousStep,
    skipStep,
    skipTour,
    completeTour
  } = useOnboarding();

  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Find and highlight target element
  useEffect(() => {
    if (!isOnboardingActive || !currentStep?.target) {
      setTargetElement(null);
      setTargetRect(null);
      return;
    }

    const findTarget = () => {
      const element = document.querySelector(currentStep.target!) as HTMLElement;
      if (element) {
        setTargetElement(element);
        const rect = element.getBoundingClientRect();
        setTargetRect(rect);
        
        // Scroll element into view
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    // Try to find element immediately
    findTarget();

    // Also try after a delay in case element loads later
    const timer = setTimeout(findTarget, 500);

    // Update on resize
    const handleResize = () => {
      if (targetElement) {
        setTargetRect(targetElement.getBoundingClientRect());
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize);
    };
  }, [isOnboardingActive, currentStep]);

  if (!isOnboardingActive || !currentStep || !currentTour) {
    return null;
  }

  const isLastStep = currentStepIndex === currentTour.steps.length - 1;
  const progress = ((currentStepIndex + 1) / currentTour.steps.length) * 100;

  const getTooltipPosition = () => {
    if (!targetRect || !currentStep.position) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      };
    }

    const tooltipWidth = 400;
    const tooltipHeight = 200;
    const padding = 20;

    switch (currentStep.position) {
      case 'top':
        return {
          top: `${targetRect.top - tooltipHeight - padding}px`,
          left: `${targetRect.left + targetRect.width / 2 - tooltipWidth / 2}px`
        };
      case 'bottom':
        return {
          top: `${targetRect.bottom + padding}px`,
          left: `${targetRect.left + targetRect.width / 2 - tooltipWidth / 2}px`
        };
      case 'left':
        return {
          top: `${targetRect.top + targetRect.height / 2 - tooltipHeight / 2}px`,
          left: `${targetRect.left - tooltipWidth - padding}px`
        };
      case 'right':
        return {
          top: `${targetRect.top + targetRect.height / 2 - tooltipHeight / 2}px`,
          left: `${targetRect.right + padding}px`
        };
      case 'center':
      default:
        return {
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        };
    }
  };

  const tooltipStyle = getTooltipPosition();

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none">
      {/* Backdrop with spotlight */}
      {targetRect && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-auto"
          onClick={currentStep.canSkip !== false ? skipStep : undefined}
        >
          <defs>
            <mask id="spotlight">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <rect
                x={targetRect.left - 5}
                y={targetRect.top - 5}
                width={targetRect.width + 10}
                height={targetRect.height + 10}
                rx="8"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.5)"
            mask="url(#spotlight)"
          />
        </svg>
      )}

      {/* Highlight border */}
      {targetRect && (
        <div
          className="absolute border-2 border-blue-500 rounded-lg pointer-events-none animate-pulse"
          style={{
            top: targetRect.top - 5,
            left: targetRect.left - 5,
            width: targetRect.width + 10,
            height: targetRect.height + 10
          }}
        />
      )}

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className="absolute bg-white dark:bg-gray-800 rounded-lg shadow-2xl pointer-events-auto"
        style={{
          ...tooltipStyle,
          width: '400px',
          maxWidth: '90vw',
          zIndex: 201
        }}
      >
        {/* Progress bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1 rounded-t-lg overflow-hidden">
          <div 
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {currentStep.title}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Step {currentStepIndex + 1} of {currentTour.steps.length}
              </p>
            </div>
            <button
              onClick={skipTour}
              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Skip tour"
            >
              <XMarkIcon className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
            {currentStep.description}
          </p>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {currentStepIndex > 0 && (
                <button
                  onClick={previousStep}
                  className="
                    inline-flex items-center px-3 py-1.5
                    text-sm text-gray-600 dark:text-gray-400
                    hover:bg-gray-100 dark:hover:bg-gray-700
                    rounded-lg transition-colors
                  "
                >
                  <ArrowLeftIcon className="w-4 h-4 mr-1" />
                  Previous
                </button>
              )}
              
              {currentStep.canSkip !== false && !isLastStep && (
                <button
                  onClick={skipStep}
                  className="
                    text-sm text-gray-500 dark:text-gray-400
                    hover:text-gray-700 dark:hover:text-gray-300
                  "
                >
                  Skip
                </button>
              )}
            </div>

            <button
              onClick={isLastStep ? completeTour : nextStep}
              className="
                inline-flex items-center px-4 py-1.5
                bg-blue-600 hover:bg-blue-700
                text-white text-sm font-medium rounded-lg
                transition-colors
              "
            >
              {isLastStep ? (
                <>
                  <CheckIcon className="w-4 h-4 mr-1" />
                  Complete
                </>
              ) : (
                <>
                  Next
                  <ArrowRightIcon className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingOverlay;