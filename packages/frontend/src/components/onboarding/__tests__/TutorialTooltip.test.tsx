/**
 * TutorialTooltip Component Tests
 *
 * Unit tests for the TutorialTooltip component including rendering,
 * positioning, navigation controls, and responsive behavior.
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { TutorialTooltip } from '../TutorialTooltip';

// Mock the tutorial config
vi.mock('@/lib/tutorial/tutorialContent', () => ({
  TUTORIAL_CONFIG: {
    tooltipOffset: 16,
    tooltipMaxWidth: 500,
  },
}));

describe('TutorialTooltip Component', () => {
  const defaultProps = {
    title: 'Tutorial Tooltip Title',
    description: 'This is the tooltip description explaining the feature.',
    stepNumber: 2,
    totalSteps: 5,
    showProgress: true,
    isFirstStep: false,
    isLastStep: false,
    onNext: vi.fn(),
    onPrevious: vi.fn(),
    onSkip: vi.fn(),
    isVisible: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('should render tooltip with title and description', () => {
      render(<TutorialTooltip {...defaultProps} />);

      expect(screen.getByText('Tutorial Tooltip Title')).toBeInTheDocument();
      expect(screen.getByText(/This is the tooltip description/)).toBeInTheDocument();
    });

    it('should not render when isVisible is false', () => {
      render(<TutorialTooltip {...defaultProps} isVisible={false} />);

      expect(screen.queryByText('Tutorial Tooltip Title')).not.toBeInTheDocument();
    });

    it('should apply custom className', () => {
      render(<TutorialTooltip {...defaultProps} className="custom-tooltip" />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('custom-tooltip');
    });

    it('should render with role="tooltip"', () => {
      render(<TutorialTooltip {...defaultProps} />);

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });

    it('should have aria-live="polite" for accessibility', () => {
      render(<TutorialTooltip {...defaultProps} />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('progress indicator', () => {
    it('should show progress indicator with step numbers', () => {
      render(<TutorialTooltip {...defaultProps} />);

      expect(screen.getByText('2/5')).toBeInTheDocument();
    });

    it('should show progress bar with correct width', () => {
      render(<TutorialTooltip {...defaultProps} />);

      const progressBar = document.querySelector('.bg-primary');
      expect(progressBar).toHaveStyle({ width: '40%' }); // 2/5 = 40%
    });

    it('should hide progress when showProgress is false', () => {
      render(<TutorialTooltip {...defaultProps} showProgress={false} />);

      expect(screen.queryByText('2/5')).not.toBeInTheDocument();
    });

    it('should hide progress when stepNumber is not provided', () => {
      render(<TutorialTooltip {...defaultProps} stepNumber={undefined} />);

      expect(screen.queryByText('2/5')).not.toBeInTheDocument();
    });

    it('should hide progress when totalSteps is not provided', () => {
      render(<TutorialTooltip {...defaultProps} totalSteps={undefined} />);

      expect(screen.queryByText('2/5')).not.toBeInTheDocument();
    });
  });

  describe('navigation buttons', () => {
    it('should render all navigation buttons when callbacks are provided', () => {
      render(<TutorialTooltip {...defaultProps} />);

      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /skip/i })).toBeInTheDocument();
    });

    it('should not render footer when no callbacks are provided', () => {
      render(
        <TutorialTooltip
          title="Title"
          description="Description"
          isVisible={true}
        />
      );

      expect(screen.queryByRole('button', { name: /back/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /next/i })).not.toBeInTheDocument();
    });

    it('should disable Back button on first step', () => {
      render(<TutorialTooltip {...defaultProps} isFirstStep={true} />);

      const backButton = screen.getByRole('button', { name: /back/i });
      expect(backButton).toBeDisabled();
    });

    it('should show "Finish" label on last step', () => {
      render(<TutorialTooltip {...defaultProps} isLastStep={true} />);

      expect(screen.getByRole('button', { name: /finish/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /next/i })).not.toBeInTheDocument();
    });

    it('should show custom next label when provided', () => {
      render(<TutorialTooltip {...defaultProps} nextLabel="Got it!" />);

      expect(screen.getByRole('button', { name: /got it!/i })).toBeInTheDocument();
    });

    it('should call onNext when Next button is clicked', () => {
      const onNext = vi.fn();
      render(<TutorialTooltip {...defaultProps} onNext={onNext} />);

      fireEvent.click(screen.getByRole('button', { name: /next/i }));
      expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('should call onPrevious when Back button is clicked', () => {
      const onPrevious = vi.fn();
      render(<TutorialTooltip {...defaultProps} onPrevious={onPrevious} />);

      fireEvent.click(screen.getByRole('button', { name: /back/i }));
      expect(onPrevious).toHaveBeenCalledTimes(1);
    });

    it('should call onSkip when Skip button is clicked', () => {
      const onSkip = vi.fn();
      render(<TutorialTooltip {...defaultProps} onSkip={onSkip} />);

      fireEvent.click(screen.getByRole('button', { name: /skip/i }));
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('should call onSkip when close (X) button is clicked', () => {
      const onSkip = vi.fn();
      render(<TutorialTooltip {...defaultProps} onSkip={onSkip} />);

      const closeButton = screen.getByRole('button', { name: /close tooltip/i });
      fireEvent.click(closeButton);
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('should not render close button when onSkip is not provided', () => {
      render(<TutorialTooltip {...defaultProps} onSkip={undefined} />);

      expect(screen.queryByRole('button', { name: /close tooltip/i })).not.toBeInTheDocument();
    });
  });

  describe('positioning', () => {
    beforeEach(() => {
      // Mock getBoundingClientRect for tooltip element
      Element.prototype.getBoundingClientRect = vi.fn(() => ({
        top: 100,
        left: 200,
        width: 300,
        height: 150,
        bottom: 250,
        right: 500,
        x: 200,
        y: 100,
        toJSON: () => {},
      }));
    });

    it('should use explicit position when provided', () => {
      const position = { top: 50, left: 100 };
      render(<TutorialTooltip {...defaultProps} position={position} />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveStyle({ top: '50px', left: '100px' });
    });

    it('should calculate position based on target selector', async () => {
      const mockTarget = document.createElement('div');
      mockTarget.setAttribute('data-testid', 'target');
      mockTarget.getBoundingClientRect = vi.fn(() => ({
        top: 200,
        left: 300,
        width: 100,
        height: 50,
        bottom: 250,
        right: 400,
        x: 300,
        y: 200,
        toJSON: () => {},
      }));

      vi.spyOn(document, 'querySelector').mockReturnValue(mockTarget);

      render(
        <TutorialTooltip
          {...defaultProps}
          targetSelector="[data-testid='target']"
          placement="bottom"
        />
      );

      await waitFor(() => {
        expect(document.querySelector).toHaveBeenCalledWith("[data-testid='target']");
      });
    });

    it('should support different placements', () => {
      const placements: Array<'top' | 'bottom' | 'left' | 'right' | 'center'> = [
        'top',
        'bottom',
        'left',
        'right',
        'center',
      ];

      placements.forEach((placement) => {
        const { unmount } = render(
          <TutorialTooltip {...defaultProps} placement={placement} />
        );
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
        unmount();
      });
    });

    it('should handle missing target selector gracefully', () => {
      vi.spyOn(document, 'querySelector').mockReturnValue(null);

      render(
        <TutorialTooltip
          {...defaultProps}
          targetSelector="[data-testid='missing']"
        />
      );

      // Should still render the tooltip (centered in viewport)
      expect(screen.getByText('Tutorial Tooltip Title')).toBeInTheDocument();
    });

    it('should apply custom maxWidth', () => {
      render(<TutorialTooltip {...defaultProps} maxWidth={600} />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveStyle({ maxWidth: '600px' });
    });
  });

  describe('animations', () => {
    it('should apply animation classes by default', () => {
      render(<TutorialTooltip {...defaultProps} />);

      const tooltip = screen.getByRole('tooltip');
      // Component uses custom animation class
      expect(tooltip).toHaveClass('tutorial-transition-all');
    });

    it('should not apply animation classes when animate is false', () => {
      render(<TutorialTooltip {...defaultProps} animate={false} />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).not.toHaveClass('transition-all');
    });
  });

  describe('responsive behavior', () => {
    it('should update position on window resize', async () => {
      render(<TutorialTooltip {...defaultProps} targetSelector="[data-testid='target']" />);

      fireEvent.resize(window);

      // Component should recalculate position (just verify no errors)
      await waitFor(() => {
        expect(screen.getByText('Tutorial Tooltip Title')).toBeInTheDocument();
      });
    });

    it('should update position on window scroll', async () => {
      render(<TutorialTooltip {...defaultProps} targetSelector="[data-testid='target']" />);

      fireEvent.scroll(window);

      // Component should recalculate position (just verify no errors)
      await waitFor(() => {
        expect(screen.getByText('Tutorial Tooltip Title')).toBeInTheDocument();
      });
    });
  });

  describe('center placement styling', () => {
    it('should apply max-w-2xl class for center placement', () => {
      render(<TutorialTooltip {...defaultProps} placement="center" />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('max-w-2xl');
    });

    it('should apply max-w-md class for non-center placements', () => {
      render(<TutorialTooltip {...defaultProps} placement="bottom" />);

      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveClass('max-w-md');
    });
  });

  describe('minimal usage', () => {
    it('should render with only title and description', () => {
      render(
        <TutorialTooltip
          title="Minimal Title"
          description="Minimal description"
          isVisible={true}
        />
      );

      expect(screen.getByText('Minimal Title')).toBeInTheDocument();
      expect(screen.getByText('Minimal description')).toBeInTheDocument();
    });

    it('should render without navigation buttons when callbacks not provided', () => {
      render(
        <TutorialTooltip
          title="No Nav"
          description="Description"
          isVisible={true}
        />
      );

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
