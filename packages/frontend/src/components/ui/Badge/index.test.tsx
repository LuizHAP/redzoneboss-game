/**
 * Badge Component Tests
 *
 * Unit tests for the Badge component.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from './index';

describe('Badge Component', () => {
  describe('rendering', () => {
    it('should render a badge with children', () => {
      render(<Badge>New</Badge>);

      expect(screen.getByText('New')).toBeInTheDocument();
    });

    it('should apply default classes', () => {
      render(<Badge>Default Badge</Badge>);

      const badge = screen.getByText('Default Badge');
      expect(badge).toHaveClass('rounded-full');
      expect(badge).toHaveClass('px-2.5');
      expect(badge).toHaveClass('py-0.5');
      expect(badge).toHaveClass('text-xs');
      expect(badge).toHaveClass('font-semibold');
    });

    it('should apply custom className', () => {
      render(<Badge className="custom-badge">Custom</Badge>);

      const badge = screen.getByText('Custom');
      expect(badge).toHaveClass('custom-badge');
    });
  });

  describe('variants', () => {
    it('should render default variant', () => {
      render(<Badge variant="default">Default</Badge>);

      const badge = screen.getByText('Default');
      expect(badge).toHaveClass('bg-primary');
      expect(badge).toHaveClass('text-primary-foreground');
      expect(badge).toHaveClass('border-transparent');
    });

    it('should render secondary variant', () => {
      render(<Badge variant="secondary">Secondary</Badge>);

      const badge = screen.getByText('Secondary');
      expect(badge).toHaveClass('bg-secondary');
      expect(badge).toHaveClass('text-secondary-foreground');
      expect(badge).toHaveClass('border-transparent');
    });

    it('should render destructive variant', () => {
      render(<Badge variant="destructive">Error</Badge>);

      const badge = screen.getByText('Error');
      expect(badge).toHaveClass('bg-destructive');
      expect(badge).toHaveClass('text-destructive-foreground');
      expect(badge).toHaveClass('border-transparent');
    });

    it('should render outline variant', () => {
      render(<Badge variant="outline">Outline</Badge>);

      const badge = screen.getByText('Outline');
      expect(badge).toHaveClass('text-foreground');
    });
  });

  describe('hover states', () => {
    it('should apply hover class for default variant', () => {
      render(<Badge variant="default">Default</Badge>);

      const badge = screen.getByText('Default');
      expect(badge).toHaveClass('hover:bg-primary/80');
    });

    it('should apply hover class for secondary variant', () => {
      render(<Badge variant="secondary">Secondary</Badge>);

      const badge = screen.getByText('Secondary');
      expect(badge).toHaveClass('hover:bg-secondary/80');
    });

    it('should apply hover class for destructive variant', () => {
      render(<Badge variant="destructive">Error</Badge>);

      const badge = screen.getByText('Error');
      expect(badge).toHaveClass('hover:bg-destructive/80');
    });
  });

  describe('focus states', () => {
    it('should have focus ring classes', () => {
      render(<Badge>Focusable</Badge>);

      const badge = screen.getByText('Focusable');
      expect(badge).toHaveClass('focus:outline-none');
      expect(badge).toHaveClass('focus:ring-2');
      expect(badge).toHaveClass('focus:ring-ring');
      expect(badge).toHaveClass('focus:ring-offset-2');
    });
  });

  describe('attributes', () => {
    it('should apply id attribute', () => {
      render(<Badge id="badge-1">Badge</Badge>);

      const badge = screen.getByText('Badge');
      expect(badge).toHaveAttribute('id', 'badge-1');
    });

    it('should apply data attributes', () => {
      render(<Badge data-testid="test-badge">Badge</Badge>);

      const badge = screen.getByTestId('test-badge');
      expect(badge).toBeInTheDocument();
    });

    it('should apply title attribute for accessibility', () => {
      render(<Badge title="Badge tooltip">Badge</Badge>);

      const badge = screen.getByText('Badge');
      expect(badge).toHaveAttribute('title', 'Badge tooltip');
    });
  });

  describe('content variations', () => {
    it('should render with text content', () => {
      render(<Badge>Text Badge</Badge>);

      expect(screen.getByText('Text Badge')).toBeInTheDocument();
    });

    it('should render with numeric content', () => {
      render(<Badge>42</Badge>);

      expect(screen.getByText('42')).toBeInTheDocument();
    });

    it('should render with emoji content', () => {
      render(<Badge>🔥 Hot</Badge>);

      expect(screen.getByText('🔥 Hot')).toBeInTheDocument();
    });

    it('should render with icon', () => {
      render(
        <Badge>
          <span data-testid="icon">★</span> Star
        </Badge>
      );

      expect(screen.getByTestId('icon')).toBeInTheDocument();
      expect(screen.getByText('Star')).toBeInTheDocument();
    });
  });

  describe('transitions', () => {
    it('should have transition classes', () => {
      render(<Badge>Animated</Badge>);

      const badge = screen.getByText('Animated');
      expect(badge).toHaveClass('transition-colors');
    });
  });

  describe('common use cases', () => {
    it('should render status badges', () => {
      const { rerender } = render(<Badge variant="default">Active</Badge>);

      expect(screen.getByText('Active')).toHaveClass('bg-primary');

      rerender(<Badge variant="secondary">Inactive</Badge>);
      expect(screen.getByText('Inactive')).toHaveClass('bg-secondary');
    });

    it('should render count badges', () => {
      render(<Badge variant="destructive">5</Badge>);

      const badge = screen.getByText('5');
      expect(badge).toHaveClass('bg-destructive');
    });

    it('should render notification badges', () => {
      render(
        <Badge variant="default">
          <span>🔔</span> 3
        </Badge>
      );

      expect(screen.getByText('🔔')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });
  });
});
