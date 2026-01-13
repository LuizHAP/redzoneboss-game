/**
 * TutorialOverlay Component
 *
 * Full-screen overlay that highlights target elements with a spotlight effect
 * and displays step content in a positioned tooltip/popover.
 */

import * as React from 'react';
import { X, ChevronRight, ChevronLeft, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import { TUTORIAL_CONFIG, type TutorialStep } from '@/lib/tutorial/tutorialContent';

/**
 * Position of the tooltip relative to the target element
 */
type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

/**
 * Bounding rectangle for an element
 */
interface ElementRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Props for TutorialOverlay component
 */
export interface TutorialOverlayProps {
  /** Current tutorial step */
  step: TutorialStep;
  /** Current step number (1-indexed) */
  stepNumber: number;
  /** Total number of steps */
  totalSteps: number;
  /** Whether this is the first step */
  isFirstStep?: boolean;
  /** Whether this is the last step */
  isLastStep?: boolean;
  /** Callback when user clicks Next */
  onNext: () => void;
  /** Callback when user clicks Previous */
  onPrevious: () => void;
  /** Callback when user clicks Skip */
  onSkip: () => void;
  /** Whether the overlay is visible */
  isVisible?: boolean;
  /** Optional custom class name */
  className?: string;
}

/**
 * Calculate tooltip position based on target element and placement
 */
function calculateTooltipPosition(
  targetRect: ElementRect | null,
  placement: TooltipPlacement,
  tooltipWidth: number,
  tooltipHeight: number
): { top: number; left: number } {
  const offset = TUTORIAL_CONFIG.tooltipOffset;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Default to center of viewport if no target
  if (!targetRect) {
    return {
      top: (viewportHeight - tooltipHeight) / 2,
      left: (viewportWidth - tooltipWidth) / 2,
    };
  }

  let top = 0;
  let left = 0;

  switch (placement) {
    case 'top':
      top = targetRect.top - tooltipHeight - offset;
      left = targetRect.left + (targetRect.width - tooltipWidth) / 2;
      break;

    case 'bottom':
      top = targetRect.top + targetRect.height + offset;
      left = targetRect.left + (targetRect.width - tooltipWidth) / 2;
      break;

    case 'left':
      top = targetRect.top + (targetRect.height - tooltipHeight) / 2;
      left = targetRect.left - tooltipWidth - offset;
      break;

    case 'right':
      top = targetRect.top + (targetRect.height - tooltipHeight) / 2;
      left = targetRect.left + targetRect.width + offset;
      break;

    case 'center':
      top = (viewportHeight - tooltipHeight) / 2;
      left = (viewportWidth - tooltipWidth) / 2;
      return { top, left };
  }

  // Ensure tooltip stays within viewport bounds
  if (left < offset) {
    left = offset;
  } else if (left + tooltipWidth > viewportWidth - offset) {
    left = viewportWidth - tooltipWidth - offset;
  }

  if (top < offset) {
    top = offset;
  } else if (top + tooltipHeight > viewportHeight - offset) {
    top = viewportHeight - tooltipHeight - offset;
  }

  return { top, left };
}

/**
 * TutorialOverlay Component
 *
 * Displays a full-screen overlay with spotlight effect highlighting the target element
 * and shows step content in a positioned tooltip.
 */
export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  stepNumber,
  totalSteps,
  isFirstStep = false,
  isLastStep = false,
  onNext,
  onPrevious,
  onSkip,
  isVisible = true,
  className,
}) => {
  const tooltipRef = React.useRef<HTMLDivElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const [targetRect, setTargetRect] = React.useState<ElementRect | null>(null);
  const [tooltipPosition, setTooltipPosition] = React.useState({ top: 0, left: 0 });
  const [_isAnimating, setIsAnimating] = React.useState(false);
  const previousActiveElementRef = React.useRef<HTMLElement | null>(null);

  /**
   * Find and measure the target element
   */
  const updateTargetElement = React.useCallback(() => {
    if (!step.targetSelector) {
      setTargetRect(null);
      return;
    }

    const element = document.querySelector(step.targetSelector);
    if (!element) {
      console.warn(`[TutorialOverlay] Target element not found: ${step.targetSelector}`);
      setTargetRect(null);
      return;
    }

    const rect = element.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }, [step.targetSelector]);

  /**
   * Update tooltip position based on target element
   */
  const updateTooltipPosition = React.useCallback(() => {
    if (!tooltipRef.current) return;

    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const placement = step.placement || 'bottom';

    const position = calculateTooltipPosition(
      targetRect,
      placement,
      tooltipRect.width,
      tooltipRect.height
    );

    setTooltipPosition(position);
  }, [targetRect, step.placement]);

  /**
   * Update target element and tooltip position on step change
   */
  React.useEffect(() => {
    if (!isVisible) return;

    // Small delay to allow DOM to settle after navigation
    const timer = setTimeout(() => {
      updateTargetElement();
    }, 50);

    return () => clearTimeout(timer);
  }, [step.id, isVisible, updateTargetElement]);

  /**
   * Update tooltip position when target rect changes
   */
  React.useEffect(() => {
    if (!isVisible) return;

    updateTooltipPosition();
  }, [targetRect, isVisible, updateTooltipPosition]);

  /**
   * Handle window resize and scroll
   */
  React.useEffect(() => {
    if (!isVisible) return;

    const handleUpdate = () => {
      updateTargetElement();
      updateTooltipPosition();
    };

    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);

    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
    };
  }, [isVisible, updateTargetElement, updateTooltipPosition]);

  /**
   * Focus management - save previous focus and restore on unmount
   */
  React.useEffect(() => {
    if (!isVisible) return;

    // Save currently focused element
    previousActiveElementRef.current = document.activeElement as HTMLElement;

    // Move focus to the tooltip after a small delay to allow rendering
    const focusTimer = setTimeout(() => {
      if (tooltipRef.current) {
        const firstButton = tooltipRef.current.querySelector('button');
        if (firstButton) {
          (firstButton as HTMLButtonElement).focus();
        }
      }
    }, 100);

    // Restore focus on unmount
    return () => {
      clearTimeout(focusTimer);
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isVisible]);

  /**
   * Focus trap - keep focus within the tutorial overlay
   */
  React.useEffect(() => {
    if (!isVisible || !tooltipRef.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        // Get all focusable elements within the tooltip
        const focusableElements = tooltipRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );

        if (!focusableElements || focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        // Trap focus within the tooltip
        if (e.shiftKey) {
          // Shift + Tab: moving backwards
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          // Tab: moving forwards
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  /**
   * Handle keyboard navigation
   */
  React.useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          onSkip();
          break;
        case 'ArrowRight':
          if (!isLastStep) {
            e.preventDefault();
            onNext();
          }
          break;
        case 'Enter':
          // Allow Enter on focused button to work naturally
          if (document.activeElement?.tagName !== 'BUTTON') {
            e.preventDefault();
            if (!isLastStep) {
              onNext();
            }
          }
          break;
        case 'ArrowLeft':
          if (!isFirstStep) {
            e.preventDefault();
            onPrevious();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isFirstStep, isLastStep, onNext, onPrevious, onSkip]);

  /**
   * Animate spotlight transition
   */
  React.useEffect(() => {
    if (!isVisible) return;

    setIsAnimating(true);
    const timer = setTimeout(() => {
      setIsAnimating(false);
    }, TUTORIAL_CONFIG.spotlightTransitionMs);

    return () => clearTimeout(timer);
  }, [step.id, isVisible]);

  if (!isVisible) return null;

  const showProgress = step.showProgress ?? true;
  const hasTarget = !!targetRect;
  const placement = step.placement || 'bottom';

  // Determine tooltip slide animation class based on placement
  const getTooltipAnimationClass = () => {
    switch (placement) {
      case 'top':
        return 'tutorial-tooltip-slide-top';
      case 'bottom':
        return 'tutorial-tooltip-slide-bottom';
      case 'left':
        return 'tutorial-tooltip-slide-left';
      case 'right':
        return 'tutorial-tooltip-slide-right';
      case 'center':
        return 'tutorial-tooltip-zoom-center';
      default:
        return 'tutorial-tooltip-slide-bottom';
    }
  };

  return (
    <div
      ref={overlayRef}
      className={cn(
        'fixed inset-0 z-50 tutorial-overlay-enter',
        className
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-step-title"
      aria-describedby="tutorial-step-description"
    >
      {/* Overlay with spotlight effect */}
      <div className="absolute inset-0">
        {/* SVG mask for spotlight */}
        <svg className="absolute inset-0 h-full w-full pointer-events-none">
          <defs>
            <mask id="tutorial-spotlight-mask">
              {/* White rectangle covers everything */}
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {/* Black rectangle cuts out the spotlight area */}
              {hasTarget && (
                <rect
                  x={targetRect.left - TUTORIAL_CONFIG.spotlightPadding}
                  y={targetRect.top - TUTORIAL_CONFIG.spotlightPadding}
                  width={targetRect.width + TUTORIAL_CONFIG.spotlightPadding * 2}
                  height={targetRect.height + TUTORIAL_CONFIG.spotlightPadding * 2}
                  rx={TUTORIAL_CONFIG.spotlightBorderRadius}
                  ry={TUTORIAL_CONFIG.spotlightBorderRadius}
                  fill="black"
                  className="tutorial-spotlight-move"
                />
              )}
            </mask>
          </defs>
          {/* Apply mask to dimmed overlay */}
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.7)"
            mask="url(#tutorial-spotlight-mask)"
          />
        </svg>

        {/* Highlight border around target */}
        {hasTarget && (
          <div
            className="absolute border-2 border-primary rounded-lg pointer-events-none tutorial-spotlight-move tutorial-spotlight-pulse"
            style={{
              top: targetRect.top - TUTORIAL_CONFIG.spotlightPadding,
              left: targetRect.left - TUTORIAL_CONFIG.spotlightPadding,
              width: targetRect.width + TUTORIAL_CONFIG.spotlightPadding * 2,
              height: targetRect.height + TUTORIAL_CONFIG.spotlightPadding * 2,
            }}
          />
        )}
      </div>

      {/* Screen reader live region for step announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        Step {stepNumber} of {totalSteps}: {step.title}
      </div>

      {/* Tooltip/Popover with step content */}
      <Card
        ref={tooltipRef}
        className={cn(
          'absolute bg-background shadow-2xl border-2 tutorial-transition-all',
          step.placement === 'center' ? 'max-w-2xl' : 'max-w-md',
          getTooltipAnimationClass()
        )}
        style={{
          top: tooltipPosition.top,
          left: tooltipPosition.left,
          maxWidth: TUTORIAL_CONFIG.tooltipMaxWidth,
        }}
      >
        {/* Header */}
        <CardHeader className="relative pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <CardTitle
                id="tutorial-step-title"
                className="text-xl font-bold text-foreground pr-8"
              >
                {step.title}
              </CardTitle>
              {showProgress && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{
                        width: `${(stepNumber / totalSteps) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                    {stepNumber}/{totalSteps}
                  </span>
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4 h-8 w-8"
              onClick={onSkip}
              aria-label="Skip tutorial"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        {/* Content */}
        <CardContent className="pb-4">
          <p id="tutorial-step-description" className="text-sm text-muted-foreground leading-relaxed">
            {step.description}
          </p>
        </CardContent>

        {/* Footer with navigation */}
        <CardFooter className="flex items-center justify-between gap-2 pt-0">
          <Button
            variant="outline"
            size="sm"
            onClick={onPrevious}
            disabled={isFirstStep}
            className="flex items-center gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onSkip}
              className="flex items-center gap-1 text-muted-foreground"
            >
              <SkipForward className="h-4 w-4" />
              Skip
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={onNext}
              className="flex items-center gap-1"
            >
              {isLastStep ? 'Finish' : 'Next'}
              {!isLastStep && <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default TutorialOverlay;
