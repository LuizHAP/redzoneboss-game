/**
 * ContextualTooltip Component
 *
 * Small, unobtrusive tooltip that appears on first view of UI elements to explain
 * their purpose. Auto-dismisses after a delay or on user interaction.
 * Tracks which tooltips have been shown to avoid repetition.
 */

import { X, Info } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

/**
 * Position of the tooltip relative to the target element
 */
export type ContextualTooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Props for ContextualTooltip component
 */
export interface ContextualTooltipProps {
  /** Unique ID for this tooltip (used for tracking) */
  id: string;
  /** Tooltip content/message */
  content: string;
  /** Child element to wrap */
  children: React.ReactNode;
  /** Preferred placement relative to target */
  placement?: ContextualTooltipPlacement;
  /** Auto-dismiss delay in milliseconds (default: 5000) */
  autoDismissDelay?: number;
  /** Whether to show a small icon indicator */
  showIcon?: boolean;
  /** Custom class name for the tooltip */
  className?: string;
  /** Whether to force show the tooltip (bypass tracking) */
  forceShow?: boolean;
  /** Callback when tooltip is dismissed */
  onDismiss?: () => void;
}

/**
 * LocalStorage key for tracking shown tooltips
 */
const STORAGE_KEY = 'contextual_tooltips_shown';

/**
 * Get list of shown tooltip IDs from localStorage
 */
function getShownTooltips(): Set<string> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return new Set(Array.isArray(parsed) ? parsed : []);
    }
  } catch (error) {
    console.warn('[ContextualTooltip] Error reading from localStorage:', error);
  }
  return new Set();
}

/**
 * Mark a tooltip as shown in localStorage
 */
function markTooltipAsShown(id: string): void {
  try {
    const shown = getShownTooltips();
    shown.add(id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(shown)));
  } catch (error) {
    console.warn('[ContextualTooltip] Error saving to localStorage:', error);
  }
}

/**
 * Check if a tooltip has been shown before
 */
function hasTooltipBeenShown(id: string): boolean {
  const shown = getShownTooltips();
  return shown.has(id);
}

/**
 * Clear all shown tooltips (for testing/reset)
 */
export function resetContextualTooltips(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[ContextualTooltip] Error clearing localStorage:', error);
  }
}

/**
 * ContextualTooltip Component
 *
 * Wraps an element and shows a small tooltip on first view to explain its purpose.
 * The tooltip auto-dismisses after a delay and tracks which ones have been shown.
 */
export const ContextualTooltip: React.FC<ContextualTooltipProps> = ({
  id,
  content,
  children,
  placement = 'right',
  autoDismissDelay = 5000,
  showIcon = true,
  className,
  forceShow = false,
  onDismiss,
}) => {
  const [isVisible, setIsVisible] = React.useState(false);
  const [position, setPosition] = React.useState({ top: 0, left: 0 });
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const tooltipRef = React.useRef<HTMLDivElement>(null);
  const autoDismissTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  /**
   * Calculate tooltip position based on wrapper element and placement
   */
  const calculatePosition = React.useCallback(() => {
    if (!wrapperRef.current || !tooltipRef.current) return;

    const wrapperRect = wrapperRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const offset = 8; // Distance from target element

    let top = 0;
    let left = 0;

    switch (placement) {
      case 'top':
        top = wrapperRect.top - tooltipRect.height - offset;
        left = wrapperRect.left + (wrapperRect.width - tooltipRect.width) / 2;
        break;

      case 'bottom':
        top = wrapperRect.bottom + offset;
        left = wrapperRect.left + (wrapperRect.width - tooltipRect.width) / 2;
        break;

      case 'left':
        top = wrapperRect.top + (wrapperRect.height - tooltipRect.height) / 2;
        left = wrapperRect.left - tooltipRect.width - offset;
        // Ensure left placement doesn't go off-screen
        if (left < 8) {
          // If left doesn't fit, try right instead
          left = wrapperRect.right + offset;
        }
        break;

      case 'right':
        top = wrapperRect.top + (wrapperRect.height - tooltipRect.height) / 2;
        left = wrapperRect.right + offset;
        break;
    }

    // Ensure tooltip stays within viewport bounds with intelligent repositioning
    const padding = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Check if tooltip fits in current position
    const fitsRight = left + tooltipRect.width <= viewportWidth - padding;
    const fitsLeft = left >= padding;
    const fitsTop = top >= padding;
    const fitsBottom = top + tooltipRect.height <= viewportHeight - padding;

    // If current placement doesn't fit, try alternatives
    if (placement === 'right' && !fitsRight && fitsLeft) {
      // Try left instead
      left = wrapperRect.left - tooltipRect.width - offset;
      if (left >= padding) {
        // Left works, keep it
      } else {
        // Neither works, center it
        left = Math.max(padding, Math.min(left, viewportWidth - tooltipRect.width - padding));
      }
    } else if (placement === 'left' && !fitsLeft && fitsRight) {
      // Try right instead
      left = wrapperRect.right + offset;
      if (left + tooltipRect.width <= viewportWidth - padding) {
        // Right works, keep it
      } else {
        // Neither works, center it
        left = Math.max(padding, Math.min(left, viewportWidth - tooltipRect.width - padding));
      }
    } else if (placement === 'top' && !fitsTop && fitsBottom) {
      // Try bottom instead
      top = wrapperRect.bottom + offset;
      if (top + tooltipRect.height <= viewportHeight - padding) {
        // Bottom works, keep it
      } else {
        // Neither works, center it
        top = Math.max(padding, Math.min(top, viewportHeight - tooltipRect.height - padding));
      }
    } else if (placement === 'bottom' && !fitsBottom && fitsTop) {
      // Try top instead
      top = wrapperRect.top - tooltipRect.height - offset;
      if (top >= padding) {
        // Top works, keep it
      } else {
        // Neither works, center it
        top = Math.max(padding, Math.min(top, viewportHeight - tooltipRect.height - padding));
      }
    }

    // Final bounds checking
    left = Math.max(padding, Math.min(left, viewportWidth - tooltipRect.width - padding));
    top = Math.max(padding, Math.min(top, viewportHeight - tooltipRect.height - padding));

    setPosition({ top, left });
  }, [placement]);

  /**
   * Dismiss the tooltip
   */
  const dismissTooltip = React.useCallback(() => {
    setIsVisible(false);
    markTooltipAsShown(id);

    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }

    onDismiss?.();
  }, [id, onDismiss]);

  /**
   * Show the tooltip on mount if it hasn't been shown before
   */
  React.useEffect(() => {
    // Skip if already shown (unless forced)
    if (!forceShow && hasTooltipBeenShown(id)) {
      return;
    }

    // Small delay to allow DOM to settle and for smooth appearance
    const showTimer = setTimeout(() => {
      setIsVisible(true);
    }, 500);

    return () => clearTimeout(showTimer);
  }, [id, forceShow]);

  /**
   * Update position when tooltip becomes visible
   */
  React.useEffect(() => {
    if (!isVisible) return;

    // Calculate initial position
    calculatePosition();

    // Recalculate on window resize or scroll
    const handleUpdate = () => {
      calculatePosition();
    };

    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);

    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
    };
  }, [isVisible, calculatePosition]);

  /**
   * Set up auto-dismiss timer
   */
  React.useEffect(() => {
    if (!isVisible || autoDismissDelay <= 0) return;

    autoDismissTimerRef.current = setTimeout(() => {
      dismissTooltip();
    }, autoDismissDelay);

    return () => {
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
        autoDismissTimerRef.current = null;
      }
    };
  }, [isVisible, autoDismissDelay, dismissTooltip]);

  /**
   * Handle keyboard navigation for dismissing tooltip
   */
  React.useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissTooltip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, dismissTooltip]);

  /**
   * Get arrow classes based on placement
   */
  const getArrowClasses = (): string => {
    const baseClasses = 'absolute w-2 h-2 bg-popover border rotate-45';

    switch (placement) {
      case 'top':
        return cn(baseClasses, 'bottom-[-5px] left-1/2 -translate-x-1/2 border-t-0 border-l-0');
      case 'bottom':
        return cn(baseClasses, 'top-[-5px] left-1/2 -translate-x-1/2 border-b-0 border-r-0');
      case 'left':
        return cn(baseClasses, 'right-[-5px] top-1/2 -translate-y-1/2 border-b-0 border-l-0');
      case 'right':
        return cn(baseClasses, 'left-[-5px] top-1/2 -translate-y-1/2 border-t-0 border-r-0');
      default:
        return baseClasses;
    }
  };

  return (
    <div ref={wrapperRef} className="inline-block relative">
      {children}

      {isVisible && (
        <div
          ref={tooltipRef}
          className={cn(
            'fixed z-50 bg-popover text-popover-foreground border shadow-lg rounded-md',
            'animate-in fade-in-0 zoom-in-95 tutorial-contextual-bounce',
            'max-w-xs tutorial-transition-fast',
            className
          )}
          style={{
            top: position.top,
            left: position.left,
          }}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {/* Arrow */}
          <div className={getArrowClasses()} />

          {/* Content */}
          <div className="relative flex items-start gap-2 p-3">
            {showIcon && (
              <Info className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
            )}
            <p className="text-sm leading-relaxed flex-1">
              {content}
            </p>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 -mr-1 -mt-1 flex-shrink-0"
              onClick={dismissTooltip}
              aria-label="Dismiss tooltip"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContextualTooltip;
