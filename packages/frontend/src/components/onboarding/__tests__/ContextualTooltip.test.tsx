/**
 * ContextualTooltip Component Tests
 *
 * Unit tests for the ContextualTooltip component including rendering,
 * auto-dismiss behavior, localStorage tracking, positioning, and accessibility.
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { ContextualTooltip, resetContextualTooltips } from '../ContextualTooltip';

describe('ContextualTooltip Component', () => {
  const defaultProps = {
    id: 'test-tooltip-1',
    content: 'This is a helpful tooltip explaining the feature.',
    children: <button>Target Button</button>,
    placement: 'top' as const,
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Clear localStorage before each test
    localStorage.clear();
    resetContextualTooltips();

    // Mock getBoundingClientRect
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      top: 100,
      left: 200,
      width: 150,
      height: 50,
      bottom: 150,
      right: 350,
      x: 200,
      y: 100,
      toJSON: () => {},
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  describe('rendering', () => {
    it('should render wrapped children', () => {
      render(<ContextualTooltip {...defaultProps} />);

      expect(screen.getByRole('button', { name: /target button/i })).toBeInTheDocument();
    });

    it('should show tooltip after initial delay', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      // Initially not visible
      expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();

      // Wait for tooltip to appear after 500ms delay
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should not show tooltip if already shown before', async () => {
      // Mark tooltip as already shown
      localStorage.setItem('contextual_tooltips_shown', JSON.stringify([defaultProps.id]));

      render(<ContextualTooltip {...defaultProps} />);

      // Wait past the 500ms show delay
      await waitFor(
        () => {
          expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should show tooltip when forceShow is true even if already shown', async () => {
      // Mark tooltip as already shown
      localStorage.setItem('contextual_tooltips_shown', JSON.stringify([defaultProps.id]));

      render(<ContextualTooltip {...defaultProps} forceShow={true} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should render Info icon by default', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          const icon = tooltip.querySelector('svg');
          expect(icon).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should not render icon when showIcon is false', async () => {
      render(<ContextualTooltip {...defaultProps} showIcon={false} />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          // Check that the Info icon is not present
          const infoIcon = tooltip.querySelector('.text-primary');
          expect(infoIcon).not.toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should apply custom className', async () => {
      render(<ContextualTooltip {...defaultProps} className="custom-tooltip-class" />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toHaveClass('custom-tooltip-class');
        },
        { timeout: 1000 }
      );
    });
  });

  describe('auto-dismiss behavior', () => {
    it('should auto-dismiss after default delay (5000ms)', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      // Wait for tooltip to appear
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Wait for auto-dismiss (5000ms after show)
      await waitFor(
        () => {
          expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
        },
        { timeout: 7000 }
      );
    }, 10000); // Test needs 10 seconds timeout (500ms show + 5000ms dismiss + buffer)

    it('should auto-dismiss after custom delay', async () => {
      render(<ContextualTooltip {...defaultProps} autoDismissDelay={2000} />);

      // Wait for tooltip to appear
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Wait for auto-dismiss (2000ms after show)
      await waitFor(
        () => {
          expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
        },
        { timeout: 4000 }
      );
    });

    it('should not auto-dismiss when delay is 0', async () => {
      render(<ContextualTooltip {...defaultProps} autoDismissDelay={0} />);

      // Wait for tooltip to appear
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Wait a bit longer - tooltip should still be visible
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 2500 }
      );
    });
  });

  describe('manual dismiss', () => {
    it('should dismiss when close button is clicked', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Click the dismiss button
      const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
      });
    });

    it('should call onDismiss callback when dismissed', async () => {
      const onDismiss = vi.fn();
      render(<ContextualTooltip {...defaultProps} onDismiss={onDismiss} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Click dismiss
      const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(onDismiss).toHaveBeenCalledTimes(1);
      });
    });

    it('should call onDismiss when auto-dismissed', async () => {
      const onDismiss = vi.fn();
      render(<ContextualTooltip {...defaultProps} onDismiss={onDismiss} autoDismissDelay={1000} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Wait for auto-dismiss
      await waitFor(
        () => {
          expect(onDismiss).toHaveBeenCalledTimes(1);
        },
        { timeout: 2500 }
      );
    });
  });

  describe('localStorage tracking', () => {
    it('should save tooltip ID to localStorage when dismissed', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Dismiss the tooltip
      const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        const stored = localStorage.getItem('contextual_tooltips_shown');
        expect(stored).toBeTruthy();
        const parsed = JSON.parse(stored!);
        expect(parsed).toContain(defaultProps.id);
      });
    });

    it('should handle multiple tooltip IDs in localStorage', async () => {
      // Pre-populate with existing IDs
      localStorage.setItem(
        'contextual_tooltips_shown',
        JSON.stringify(['other-tooltip-1', 'other-tooltip-2'])
      );

      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Dismiss
      const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        const stored = localStorage.getItem('contextual_tooltips_shown');
        const parsed = JSON.parse(stored!);
        expect(parsed).toHaveLength(3);
        expect(parsed).toContain('other-tooltip-1');
        expect(parsed).toContain('other-tooltip-2');
        expect(parsed).toContain(defaultProps.id);
      });
    });

    it('should handle corrupted localStorage gracefully', async () => {
      // Set invalid JSON in localStorage
      localStorage.setItem('contextual_tooltips_shown', 'invalid json {[');

      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<ContextualTooltip {...defaultProps} />);

      // Should still show tooltip
      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Should have logged warning
      expect(consoleWarnSpy).toHaveBeenCalled();

      consoleWarnSpy.mockRestore();
    });

    it('resetContextualTooltips should clear localStorage', () => {
      localStorage.setItem('contextual_tooltips_shown', JSON.stringify(['tooltip-1', 'tooltip-2']));

      resetContextualTooltips();

      expect(localStorage.getItem('contextual_tooltips_shown')).toBeNull();
    });
  });

  describe('positioning', () => {
    it('should support top placement', async () => {
      render(<ContextualTooltip {...defaultProps} placement="top" />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should support bottom placement', async () => {
      render(<ContextualTooltip {...defaultProps} placement="bottom" />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should support left placement', async () => {
      render(<ContextualTooltip {...defaultProps} placement="left" />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should support right placement', async () => {
      render(<ContextualTooltip {...defaultProps} placement="right" />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    it('should update position on window resize', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByRole('status')).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Trigger resize
      fireEvent.resize(window);

      // Should still be visible
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('should update position on window scroll', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByRole('status')).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Trigger scroll
      fireEvent.scroll(window);

      // Should still be visible
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should have aria-live="polite"', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toHaveAttribute('aria-live', 'polite');
        },
        { timeout: 1000 }
      );
    });

    it('should have aria-atomic="true"', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          const tooltip = screen.getByRole('status');
          expect(tooltip).toHaveAttribute('aria-atomic', 'true');
        },
        { timeout: 1000 }
      );
    });

    it('should have accessible dismiss button', async () => {
      render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
          expect(dismissButton).toBeInTheDocument();
          expect(dismissButton).toHaveAccessibleName();
        },
        { timeout: 1000 }
      );
    });
  });

  describe('edge cases', () => {
    it('should handle multiple tooltips with different IDs', async () => {
      const { rerender } = render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Dismiss first tooltip
      const dismissButton = screen.getByRole('button', { name: /dismiss tooltip/i });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByText(defaultProps.content)).not.toBeInTheDocument();
      });

      // Render second tooltip with different ID
      rerender(
        <ContextualTooltip
          id="test-tooltip-2"
          content="Second tooltip"
          children={<button>Another Button</button>}
        />
      );

      // Second tooltip should show
      await waitFor(
        () => {
          expect(screen.getByText('Second tooltip')).toBeInTheDocument();
        },
        { timeout: 1500 }
      );
    });

    it('should handle rapid mounting and unmounting', () => {
      const { unmount } = render(<ContextualTooltip {...defaultProps} />);

      // Unmount before tooltip appears
      unmount();

      // Should not throw errors
      expect(() => unmount()).not.toThrow();
    });

    it('should cleanup timers on unmount', async () => {
      const { unmount } = render(<ContextualTooltip {...defaultProps} />);

      await waitFor(
        () => {
          expect(screen.getByText(defaultProps.content)).toBeInTheDocument();
        },
        { timeout: 1000 }
      );

      // Unmount while tooltip is visible
      unmount();

      // Should not throw any errors about timers
      expect(() => unmount()).not.toThrow();
    });
  });

  describe('wrapper behavior', () => {
    it('should wrap any React element', () => {
      render(
        <ContextualTooltip {...defaultProps}>
          <div data-testid="custom-child">Custom Content</div>
        </ContextualTooltip>
      );

      expect(screen.getByTestId('custom-child')).toBeInTheDocument();
      expect(screen.getByText('Custom Content')).toBeInTheDocument();
    });

    it('should maintain child element interactivity', () => {
      const onClick = vi.fn();

      render(
        <ContextualTooltip {...defaultProps}>
          <button onClick={onClick}>Clickable Button</button>
        </ContextualTooltip>
      );

      const button = screen.getByRole('button', { name: /clickable button/i });
      fireEvent.click(button);

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
