/**
 * TutorialTooltip Component
 *
 * Standalone tooltip/popover component for displaying tutorial step content.
 * Can be positioned relative to a target element or at a specific coordinate.
 * Includes title, description, progress indicator, and navigation controls.
 */

import { X, ChevronRight, ChevronLeft, SkipForward } from 'lucide-react';
import * as React from 'react';

import { Button } from '@game/components/ui/button/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { TUTORIAL_CONFIG } from '@game/lib/tutorial/tutorialContent';
import { cn } from '@game/lib/utils';

/**
 * Position of the tooltip
 */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

/**
 * Position coordinates
 */
export interface TooltipPosition {
  top: number;
  left: number;
}

/**
 * Props for TutorialTooltip component
 */
export interface TutorialTooltipProps {
  /** Step title */
  title: string;
  /** Step description/content */
  description: string;
  /** Current step number (1-indexed) */
  stepNumber?: number;
  /** Total number of steps */
  totalSteps?: number;
  /** Whether to show progress indicator */
  showProgress?: boolean;
  /** Whether this is the first step */
  isFirstStep?: boolean;
  /** Whether this is the last step */
  isLastStep?: boolean;
  /** Callback when user clicks Next */
  onNext?: () => void;
  /** Callback when user clicks Previous */
  onPrevious?: () => void;
  /** Callback when user clicks Skip/Close */
  onSkip?: () => void;
  /** Position coordinates (top, left in pixels) */
  position?: TooltipPosition;
  /** Target element selector for auto-positioning */
  targetSelector?: string;
  /** Preferred placement relative to target */
  placement?: TooltipPlacement;
  /** Whether the tooltip is visible */
  isVisible?: boolean;
  /** Custom class name */
  className?: string;
  /** Optional custom width */
  maxWidth?: number;
  /** Whether to animate in/out */
  animate?: boolean;
  /** Custom label for the next button (e.g., "Finish", "Got it") */
  nextLabel?: string;
}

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
 * Calculate tooltip position based on target element and placement
 */
function calculateTooltipPosition(
  targetRect: ElementRect | null,
  placement: TooltipPlacement,
  tooltipWidth: number,
  tooltipHeight: number,
  offset: number = TUTORIAL_CONFIG.tooltipOffset
): TooltipPosition {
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

  // Ensure tooltip stays within viewport bounds with padding
  const padding = offset;
  if (left < padding) {
    left = padding;
  } else if (left + tooltipWidth > viewportWidth - padding) {
    left = viewportWidth - tooltipWidth - padding;
  }

  if (top < padding) {
    top = padding;
  } else if (top + tooltipHeight > viewportHeight - padding) {
    top = viewportHeight - tooltipHeight - padding;
  }

  return { top, left };
}

/**
 * TutorialTooltip Component
 *
 * Displays tutorial step content in a positioned tooltip/popover with
 * title, description, progress indicator, and navigation controls.
 */
export const TutorialTooltip: React.FC<TutorialTooltipProps> = ({
  title,
  description,
  stepNumber,
  totalSteps,
  showProgress = true,
  isFirstStep = false,
  isLastStep = false,
  onNext,
  onPrevious,
  onSkip,
  position,
  targetSelector,
  placement = 'bottom',
  isVisible = true,
  className,
  maxWidth = TUTORIAL_CONFIG.tooltipMaxWidth,
  animate = true,
  nextLabel,
}) => {
  const tooltipRef = React.useRef<HTMLDivElement>(null);
  const [calculatedPosition, setCalculatedPosition] = React.useState<TooltipPosition>(
    position || { top: 0, left: 0 }
  );
  const [targetRect, setTargetRect] = React.useState<ElementRect | null>(null);
  const previousActiveElementRef = React.useRef<HTMLElement | null>(null);

  /**
   * Find and measure the target element
   */
  const updateTargetElement = React.useCallback(() => {
    if (targetSelector == null) {
      setTargetRect(null);
      return;
    }

    const element = document.querySelector(targetSelector);
    if (!element) {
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
  }, [targetSelector]);

  /**
   * Calculate tooltip position
   */
  const updateTooltipPosition = React.useCallback(() => {
    if (!tooltipRef.current) return;

    // If explicit position provided, use it
    if (position) {
      setCalculatedPosition(position);
      return;
    }

    // Otherwise calculate based on target element
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const newPosition = calculateTooltipPosition(
      targetRect,
      placement,
      tooltipRect.width,
      tooltipRect.height
    );
    setCalculatedPosition(newPosition);
  }, [position, targetRect, placement]);

  /**
   * Update target element when selector changes
   */
  React.useEffect(() => {
    if (!isVisible || targetSelector == null) return;

    // Small delay to allow DOM to settle
    const timer = setTimeout(() => {
      updateTargetElement();
    }, 50);

    return () => clearTimeout(timer);
  }, [targetSelector, isVisible, updateTargetElement]);

  /**
   * Update tooltip position when dependencies change
   */
  React.useEffect(() => {
    if (!isVisible) return;

    updateTooltipPosition();
  }, [isVisible, updateTooltipPosition]);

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

    // Move focus to the first interactive element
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
   * Handle keyboard navigation for tooltip
   */
  React.useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onSkip) {
        e.preventDefault();
        onSkip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onSkip]);

  if (!isVisible) return null;

  // Show progress only if we have the required data
  const displayProgress = showProgress && stepNumber != null && totalSteps != null;

  // Determine button label
  const defaultNextLabel = isLastStep ? 'Finish' : 'Next';
  const finalNextLabel = nextLabel !== undefined && nextLabel !== '' ? nextLabel : defaultNextLabel;

  // Determine tooltip slide animation class based on placement
  const getTooltipAnimationClass = () => {
    if (!animate) return '';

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
    <Card
      ref={tooltipRef}
      className={cn(
        'fixed bg-background shadow-2xl border-2 z-50',
        animate && 'tutorial-transition-all',
        placement === 'center' ? 'max-w-2xl' : 'max-w-md',
        getTooltipAnimationClass(),
        className
      )}
      style={{
        top: calculatedPosition.top,
        left: calculatedPosition.left,
        maxWidth: maxWidth,
      }}
      role="tooltip"
      aria-live="polite"
      aria-atomic="true"
      tabIndex={-1}
    >
      {/* Header */}
      <CardHeader className="relative pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-xl font-bold text-foreground pr-8">{title}</CardTitle>
            {displayProgress && (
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
          {onSkip && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4 h-8 w-8"
              onClick={onSkip}
              aria-label="Close tooltip"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="pb-4">
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </CardContent>

      {/* Footer with navigation */}
      {(onNext || onPrevious || onSkip) && (
        <CardFooter className="flex items-center justify-between gap-2 pt-0">
          {onPrevious && (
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
          )}

          <div className="flex items-center gap-2 ml-auto">
            {onSkip && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onSkip}
                className="flex items-center gap-1 text-muted-foreground"
              >
                <SkipForward className="h-4 w-4" />
                Skip
              </Button>
            )}
            {onNext && (
              <Button
                variant="default"
                size="sm"
                onClick={onNext}
                className="flex items-center gap-1"
              >
                {finalNextLabel}
                {!isLastStep && <ChevronRight className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default TutorialTooltip;
