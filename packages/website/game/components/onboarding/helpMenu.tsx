/**
 * HelpMenu Component
 *
 * Dropdown menu accessible from header with links to Quick Start Guide
 * and option to replay tutorial. Includes keyboard shortcut hints.
 */

import { HelpCircle, BookOpen, RotateCcw, Keyboard } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';

import { Button } from '@game/components/ui/button/button';
import { Card } from '@game/components/ui/card/card';
import { useOnboarding } from '@game/lib/onboarding';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

/**
 * Props for HelpMenu component
 */
export interface HelpMenuProps {
  /** Optional CSS class name */
  className?: string;
  /** Optional button variant */
  variant?: 'default' | 'ghost' | 'outline';
  /** Optional button size */
  size?: 'default' | 'sm' | 'icon';
}

/**
 * HelpMenu Component
 *
 * Displays a help icon button that opens a dropdown menu with:
 * - Link to Quick Start Guide
 * - Replay Tutorial option
 * - Keyboard shortcut hints
 */
export const HelpMenu: React.FC<HelpMenuProps> = ({
  className,
  variant = 'ghost',
  size = 'icon',
}) => {
  const router = useRouter();
  const { resetTutorial, startTutorial } = useOnboarding();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  /**
   * Toggle dropdown menu
   */
  const toggleMenu = React.useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  /**
   * Close menu
   */
  const closeMenu = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  /**
   * Handle clicking outside to close menu
   */
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
    return undefined;
  }, [isOpen, closeMenu]);

  /**
   * Handle keyboard shortcuts
   */
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Open help menu with ? or F1
      if (event.key === '?' || event.key === 'F1') {
        event.preventDefault();
        setIsOpen(true);
      }
      // Close menu with Escape
      if (event.key === 'Escape' && isOpen) {
        closeMenu();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  /**
   * Navigate to Quick Start Guide
   */
  const handleViewGuide = React.useCallback(() => {
    closeMenu();
    router.push(gamePaths.help);
  }, [router, closeMenu]);

  /**
   * Replay tutorial
   */
  const handleReplayTutorial = React.useCallback(async () => {
    setIsLoading(true);
    try {
      await resetTutorial();
      closeMenu();
      // Navigate to dashboard and start tutorial
      router.push(gamePaths.dashboard);
      // Small delay to let page load
      setTimeout(() => {
        startTutorial('franchise-selection');
      }, 500);
    } catch (error) {
      console.error('Failed to replay tutorial:', error);
    } finally {
      setIsLoading(false);
    }
  }, [resetTutorial, startTutorial, router, closeMenu]);

  return (
    <div className={cn('relative', className)}>
      {/* Help Button */}
      <Button
        ref={buttonRef}
        variant={variant}
        size={size}
        onClick={toggleMenu}
        aria-label="Help menu"
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="relative"
      >
        <HelpCircle className="h-5 w-5" />
      </Button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          ref={menuRef}
          className="absolute right-0 mt-2 z-50 animate-in fade-in-0 zoom-in-95"
          style={{ minWidth: '240px' }}
        >
          <Card className="p-2 shadow-lg border">
            {/* Menu Items */}
            <div className="flex flex-col gap-1">
              {/* Quick Start Guide */}
              <button
                onClick={handleViewGuide}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm',
                  'hover:bg-accent hover:text-accent-foreground',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'text-left w-full'
                )}
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>Quick Start Guide</span>
              </button>

              {/* Replay Tutorial */}
              <button
                onClick={() => {
                  handleReplayTutorial().catch((err) =>
                    console.error('[HelpMenu] handleReplayTutorial:', err)
                  );
                }}
                disabled={isLoading}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm',
                  'hover:bg-accent hover:text-accent-foreground',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'text-left w-full disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                <RotateCcw className={cn('h-4 w-4 shrink-0', isLoading && 'animate-spin')} />
                <span>{isLoading ? 'Starting...' : 'Replay Tutorial'}</span>
              </button>

              {/* Divider */}
              <div className="h-px bg-border my-1" />

              {/* Keyboard Shortcuts Hint */}
              <div className="px-3 py-2 text-xs text-muted-foreground flex items-center gap-2">
                <Keyboard className="h-3 w-3 shrink-0" />
                <span>
                  Press{' '}
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-muted rounded border">
                    ?
                  </kbd>{' '}
                  or{' '}
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-muted rounded border">
                    F1
                  </kbd>
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default HelpMenu;
