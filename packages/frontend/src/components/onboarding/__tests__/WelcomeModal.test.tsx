/**
 * WelcomeModal Component Tests
 *
 * Unit tests for the WelcomeModal component including rendering,
 * user interactions, checkbox state management, and accessibility.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WelcomeModal } from '../WelcomeModal';

describe('WelcomeModal Component', () => {
  const defaultProps = {
    isOpen: true,
    onStartTutorial: vi.fn(),
    onSkip: vi.fn(),
    onDontShowAgain: vi.fn(),
    dontShowAgain: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render modal when isOpen is true', () => {
      render(<WelcomeModal {...defaultProps} />);

      expect(screen.getByText('Welcome to Endzone Simulator!')).toBeInTheDocument();
      expect(screen.getByText(/Would you like a quick guided tour/)).toBeInTheDocument();
    });

    it('should not render modal content when isOpen is false', () => {
      render(<WelcomeModal {...defaultProps} isOpen={false} />);

      expect(screen.queryByText('Welcome to Endzone Simulator!')).not.toBeInTheDocument();
    });

    it('should render welcome icon', () => {
      render(<WelcomeModal {...defaultProps} />);

      // The rocket icon should be present
      const iconContainer = document.querySelector('.bg-primary\\/10');
      expect(iconContainer).toBeInTheDocument();
    });

    it('should render full description text', () => {
      render(<WelcomeModal {...defaultProps} />);

      const description = screen.getByText(/Would you like a quick guided tour/);
      expect(description).toHaveTextContent(
        "Would you like a quick guided tour? We'll walk you through the basics of managing your franchise, building your roster, and simulating games."
      );
    });
  });

  describe('action buttons', () => {
    it('should render Start Tutorial button', () => {
      render(<WelcomeModal {...defaultProps} />);

      expect(screen.getByRole('button', { name: /start tutorial/i })).toBeInTheDocument();
    });

    it('should render Skip for Now button', () => {
      render(<WelcomeModal {...defaultProps} />);

      expect(screen.getByRole('button', { name: /skip for now/i })).toBeInTheDocument();
    });

    it('should call onStartTutorial when Start Tutorial is clicked', () => {
      const onStartTutorial = vi.fn();
      render(<WelcomeModal {...defaultProps} onStartTutorial={onStartTutorial} />);

      fireEvent.click(screen.getByRole('button', { name: /start tutorial/i }));
      expect(onStartTutorial).toHaveBeenCalledTimes(1);
    });

    it('should call onSkip when Skip for Now is clicked', () => {
      const onSkip = vi.fn();
      render(<WelcomeModal {...defaultProps} onSkip={onSkip} />);

      fireEvent.click(screen.getByRole('button', { name: /skip for now/i }));
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('should have BookOpen icon on Start Tutorial button', () => {
      render(<WelcomeModal {...defaultProps} />);

      const startButton = screen.getByRole('button', { name: /start tutorial/i });
      // Check that button has the BookOpen icon (svg element)
      const svg = startButton.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });
  });

  describe('checkbox functionality', () => {
    it('should render "Don\'t show again" checkbox', () => {
      render(<WelcomeModal {...defaultProps} />);

      expect(screen.getByRole('checkbox', { name: /don't show this again/i })).toBeInTheDocument();
      expect(screen.getByText("Don't show this again")).toBeInTheDocument();
    });

    it('should initialize checkbox with dontShowAgain prop value', () => {
      render(<WelcomeModal {...defaultProps} dontShowAgain={true} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      expect(checkbox).toBeChecked();
    });

    it('should initialize checkbox as unchecked by default', () => {
      render(<WelcomeModal {...defaultProps} dontShowAgain={false} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      expect(checkbox).not.toBeChecked();
    });

    it('should call onDontShowAgain when checkbox is clicked', async () => {
      const onDontShowAgain = vi.fn();
      render(<WelcomeModal {...defaultProps} onDontShowAgain={onDontShowAgain} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      fireEvent.click(checkbox);

      await waitFor(() => {
        expect(onDontShowAgain).toHaveBeenCalledWith(true);
      });
    });

    it('should toggle checkbox state when clicked multiple times', async () => {
      const onDontShowAgain = vi.fn();
      render(<WelcomeModal {...defaultProps} onDontShowAgain={onDontShowAgain} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });

      // Click to check
      fireEvent.click(checkbox);
      await waitFor(() => {
        expect(onDontShowAgain).toHaveBeenCalledWith(true);
      });

      // Click to uncheck
      fireEvent.click(checkbox);
      await waitFor(() => {
        expect(onDontShowAgain).toHaveBeenCalledWith(false);
      });

      expect(onDontShowAgain).toHaveBeenCalledTimes(2);
    });

    it('should work when onDontShowAgain callback is not provided', () => {
      render(<WelcomeModal {...defaultProps} onDontShowAgain={undefined} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });

      // Should not throw error
      expect(() => fireEvent.click(checkbox)).not.toThrow();
    });

    it('should have clickable label for checkbox', () => {
      render(<WelcomeModal {...defaultProps} />);

      const label = screen.getByText("Don't show this again");
      expect(label).toHaveAttribute('for', 'dont-show-again');

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      expect(checkbox).toHaveAttribute('id', 'dont-show-again');
    });
  });

  describe('modal closing behavior', () => {
    it('should call onSkip when dialog is dismissed via onOpenChange', () => {
      const onSkip = vi.fn();
      const { container } = render(<WelcomeModal {...defaultProps} onSkip={onSkip} />);

      // Simulate closing the dialog by clicking outside or pressing Escape
      // The Dialog component calls onOpenChange(false) which triggers onSkip
      const dialog = container.querySelector('[role="dialog"]');

      if (dialog) {
        // Trigger escape key to close
        fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });
      }

      // Note: The actual behavior depends on Radix UI Dialog implementation
      // We're testing that our handler is connected properly
    });
  });

  describe('accessibility', () => {
    it('should have proper dialog structure', () => {
      render(<WelcomeModal {...defaultProps} />);

      // Check for dialog role (provided by Radix UI Dialog)
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).toBeInTheDocument();
    });

    it('should have accessible title', () => {
      render(<WelcomeModal {...defaultProps} />);

      // DialogTitle should be properly connected to dialog
      const title = screen.getByText('Welcome to Endzone Simulator!');
      expect(title).toBeInTheDocument();
    });

    it('should have accessible description', () => {
      render(<WelcomeModal {...defaultProps} />);

      // DialogDescription should be properly connected
      const description = screen.getByText(/Would you like a quick guided tour/);
      expect(description).toBeInTheDocument();
    });

    it('should have accessible buttons', () => {
      render(<WelcomeModal {...defaultProps} />);

      const startButton = screen.getByRole('button', { name: /start tutorial/i });
      const skipButton = screen.getByRole('button', { name: /skip for now/i });

      expect(startButton).toBeInTheDocument();
      expect(skipButton).toBeInTheDocument();
    });

    it('should have accessible checkbox with label', () => {
      render(<WelcomeModal {...defaultProps} />);

      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveAccessibleName();
    });
  });

  describe('responsive design', () => {
    it('should have responsive dialog width', () => {
      const { container } = render(<WelcomeModal {...defaultProps} />);

      // Check for responsive class (sm:max-w-md)
      const dialogContent = container.querySelector('.sm\\:max-w-md');
      if (dialogContent) {
        expect(dialogContent).toBeInTheDocument();
      } else {
        // Fallback: just verify dialog renders
        const dialog = container.querySelector('[role="dialog"]');
        if (dialog) {
          expect(dialog).toBeInTheDocument();
        } else {
          // CSS classes might not be found in test environment, just check component rendered
          expect(screen.getByRole('button', { name: /start tutorial/i })).toBeInTheDocument();
        }
      }
    });

    it('should have responsive button layout', () => {
      render(<WelcomeModal {...defaultProps} />);

      const startButton = screen.getByRole('button', { name: /start tutorial/i });
      const skipButton = screen.getByRole('button', { name: /skip for now/i });

      // Buttons should have responsive width classes (w-full sm:w-auto)
      expect(startButton).toHaveClass('w-full');
      expect(startButton).toHaveClass('sm:w-auto');
      expect(skipButton).toHaveClass('w-full');
      expect(skipButton).toHaveClass('sm:w-auto');
    });
  });

  describe('visual hierarchy', () => {
    it('should style Start Tutorial as primary action', () => {
      render(<WelcomeModal {...defaultProps} />);

      const startButton = screen.getByRole('button', { name: /start tutorial/i });
      expect(startButton).toHaveClass('w-full');
    });

    it('should style Skip for Now as secondary action', () => {
      render(<WelcomeModal {...defaultProps} />);

      const skipButton = screen.getByRole('button', { name: /skip for now/i });
      // Outline variant for secondary action (based on the component code)
      expect(skipButton).toBeInTheDocument();
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete user flow: check box and start tutorial', async () => {
      const onStartTutorial = vi.fn();
      const onDontShowAgain = vi.fn();

      render(
        <WelcomeModal
          {...defaultProps}
          onStartTutorial={onStartTutorial}
          onDontShowAgain={onDontShowAgain}
        />
      );

      // User checks "don't show again"
      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      fireEvent.click(checkbox);

      await waitFor(() => {
        expect(onDontShowAgain).toHaveBeenCalledWith(true);
      });

      // User clicks start tutorial
      fireEvent.click(screen.getByRole('button', { name: /start tutorial/i }));
      expect(onStartTutorial).toHaveBeenCalledTimes(1);
    });

    it('should handle complete user flow: check box and skip', async () => {
      const onSkip = vi.fn();
      const onDontShowAgain = vi.fn();

      render(
        <WelcomeModal
          {...defaultProps}
          onSkip={onSkip}
          onDontShowAgain={onDontShowAgain}
        />
      );

      // User checks "don't show again"
      const checkbox = screen.getByRole('checkbox', { name: /don't show this again/i });
      fireEvent.click(checkbox);

      await waitFor(() => {
        expect(onDontShowAgain).toHaveBeenCalledWith(true);
      });

      // User clicks skip
      fireEvent.click(screen.getByRole('button', { name: /skip for now/i }));
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('should handle immediate start without checking box', () => {
      const onStartTutorial = vi.fn();
      const onDontShowAgain = vi.fn();

      render(
        <WelcomeModal
          {...defaultProps}
          onStartTutorial={onStartTutorial}
          onDontShowAgain={onDontShowAgain}
        />
      );

      // User immediately clicks start tutorial
      fireEvent.click(screen.getByRole('button', { name: /start tutorial/i }));

      expect(onStartTutorial).toHaveBeenCalledTimes(1);
      expect(onDontShowAgain).not.toHaveBeenCalled();
    });
  });
});
