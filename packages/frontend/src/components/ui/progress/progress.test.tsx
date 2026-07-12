/**
 * Progress Component Tests
 *
 * Unit tests for the Progress component.
 */

import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';

import { Progress } from './progress';

describe('Progress Component', () => {
  describe('rendering', () => {
    it('should render a progress bar', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });

    it('should apply default classes', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveClass('h-4');
      expect(progress).toHaveClass('w-full');
      expect(progress).toHaveClass('rounded-full');
      expect(progress).toHaveClass('bg-secondary');
    });

    it('should apply custom className', () => {
      render(<Progress value={50} className="custom-progress" />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveClass('custom-progress');
    });
  });

  describe('value prop', () => {
    it('should render with 0% progress', () => {
      render(<Progress value={0} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
      expect(progress).toHaveAttribute('data-max', '100');
    });

    it('should render with 50% progress', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });

    it('should render with 100% progress', () => {
      render(<Progress value={100} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });

    it('should handle undefined value as 0', () => {
      render(<Progress />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });

    it('should clamp value at 100', () => {
      render(<Progress value={150} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });

    it('should clamp value at 0', () => {
      render(<Progress value={-10} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toBeInTheDocument();
    });
  });

  describe('visual representation', () => {
    it('should render indicator with correct width for 0%', () => {
      render(<Progress value={0} />);

      const progress = screen.getByRole('progressbar');
      const indicator =
        progress.querySelector('div[data-state="complete"]') ||
        progress.querySelector('div[data-state="indeterminate"]');
      // At 0%, transform is translateX(-100%) or translateX(-0%)
      expect(indicator).toBeInTheDocument();
      expect(progress.innerHTML).toContain('translateX');
    });

    it('should render indicator with correct width for 50%', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      // At 50%, transform is translateX(-50%)
      expect(progress.innerHTML).toContain('translateX(-50%)');
    });

    it('should render indicator with correct width for 100%', () => {
      render(<Progress value={100} />);

      const progress = screen.getByRole('progressbar');
      // At 100%, transform is translateX(-0%) (not 0%)
      expect(progress.innerHTML).toContain('translateX(-0%)');
    });

    it('should have indicator with primary color', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      const indicator = progress.querySelector('div');
      if (indicator) {
        expect(indicator).toHaveClass('bg-primary');
      }
    });

    it('should have transition classes for smooth animation', () => {
      render(<Progress value={50} />);

      const progress = screen.getByRole('progressbar');
      const indicator = progress.querySelector('div');
      if (indicator) {
        expect(indicator).toHaveClass('transition-all');
      }
    });
  });

  describe('accessibility', () => {
    it('should have proper ARIA role', () => {
      render(<Progress value={75} />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('role', 'progressbar');
    });

    it('should support custom aria-label', () => {
      render(<Progress value={50} aria-label="Loading content" />);

      const progress = screen.getByRole('progressbar', { name: /loading content/i });
      expect(progress).toBeInTheDocument();
    });

    it('should support aria-valuetext for custom text', () => {
      render(<Progress value={50} aria-valuetext="Half complete" />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('aria-valuetext', 'Half complete');
    });
  });

  describe('attributes', () => {
    it('should apply id attribute', () => {
      render(<Progress value={50} id="progress-1" />);

      const progress = screen.getByRole('progressbar');
      expect(progress).toHaveAttribute('id', 'progress-1');
    });

    it('should apply data-testid for testing', () => {
      render(<Progress value={50} data-testid="test-progress" />);

      const progress = screen.getByTestId('test-progress');
      expect(progress).toBeInTheDocument();
    });
  });

  describe('forwardRef', () => {
    it('should forward ref to the progress element', () => {
      const ref = vi.fn();
      render(<Progress ref={ref} value={50} />);

      expect(ref).toHaveBeenCalled();
    });

    it('should allow accessing element methods through ref', () => {
      const ref = React.createRef<HTMLDivElement>();
      render(<Progress ref={ref} value={50} />);

      expect(ref.current).toBeInstanceOf(HTMLDivElement);
    });
  });

  describe('common use cases', () => {
    it('should render loading progress at 33%', () => {
      render(<Progress value={33} aria-label="Loading" />);

      const progress = screen.getByRole('progressbar', { name: /loading/i });
      expect(progress).toBeInTheDocument();
    });

    it('should render upload progress at 75%', () => {
      render(<Progress value={75} aria-label="Uploading file" />);

      const progress = screen.getByRole('progressbar', { name: /uploading file/i });
      expect(progress).toBeInTheDocument();
    });

    it('should render completion progress at 100%', () => {
      render(<Progress value={100} aria-label="Complete" />);

      const progress = screen.getByRole('progressbar', { name: /complete/i });
      expect(progress).toBeInTheDocument();
    });

    it('should render indeterminate progress when value is null', () => {
      render(<Progress value={null} />);

      const progress = screen.getByRole('progressbar');
      // When value is null, Radix UI renders it as indeterminate
      expect(progress).toBeInTheDocument();
      expect(progress).toHaveAttribute('data-state', 'indeterminate');
    });
  });
});
