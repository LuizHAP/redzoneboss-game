/**
 * WelcomeModal Component
 *
 * Modal shown to first-time users asking if they want to start the tutorial.
 * Includes options to start tutorial, skip for now, or never show again.
 */

import * as React from 'react';
import { Rocket, BookOpen } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

/**
 * Props for WelcomeModal component
 */
export interface WelcomeModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when user starts the tutorial */
  onStartTutorial: () => void;
  /** Callback when user skips the tutorial */
  onSkip: () => void;
  /** Callback when user checks "Don't show again" */
  onDontShowAgain?: (checked: boolean) => void;
  /** Whether the "Don't show again" checkbox is checked */
  dontShowAgain?: boolean;
}

/**
 * WelcomeModal Component
 *
 * Displays a welcoming modal for first-time users with options to:
 * - Start the guided tutorial
 * - Skip for now
 * - Never show this modal again
 */
export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  onStartTutorial,
  onSkip,
  onDontShowAgain,
  dontShowAgain = false,
}) => {
  const [localDontShowAgain, setLocalDontShowAgain] = React.useState(dontShowAgain);

  /**
   * Handle checkbox state change
   */
  const handleCheckboxChange = React.useCallback(
    (checked: boolean) => {
      setLocalDontShowAgain(checked);
      onDontShowAgain?.(checked);
    },
    [onDontShowAgain]
  );

  /**
   * Handle skip with "don't show again" logic
   */
  const handleSkip = React.useCallback(() => {
    onSkip();
  }, [onSkip]);

  /**
   * Handle start tutorial
   */
  const handleStartTutorial = React.useCallback(() => {
    onStartTutorial();
  }, [onStartTutorial]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleSkip()}>
      <DialogContent className="sm:max-w-md">
        {/* Header */}
        <DialogHeader className="text-center sm:text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Rocket className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-2xl font-bold">
            Welcome to Endzone Simulator!
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed pt-2">
            Would you like a quick guided tour? We'll walk you through the basics
            of managing your franchise, building your roster, and simulating games.
          </DialogDescription>
        </DialogHeader>

        {/* Content - Don't show again checkbox */}
        <div className="flex items-center space-x-2 py-4">
          <Checkbox
            id="dont-show-again"
            checked={localDontShowAgain}
            onCheckedChange={handleCheckboxChange}
          />
          <Label
            htmlFor="dont-show-again"
            className="text-sm font-normal cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Don't show this again
          </Label>
        </div>

        {/* Footer with action buttons */}
        <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2">
          <Button
            variant="outline"
            onClick={handleSkip}
            className="w-full sm:w-auto"
          >
            Skip for Now
          </Button>
          <Button
            variant="default"
            onClick={handleStartTutorial}
            className="w-full sm:w-auto flex items-center gap-2"
          >
            <BookOpen className="h-4 w-4" />
            Start Tutorial
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WelcomeModal;
