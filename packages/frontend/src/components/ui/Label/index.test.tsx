/**
 * Label Component Tests
 *
 * Unit tests for the Label component.
 */

import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';

import { Label } from './index';

describe('Label Component', () => {
  describe('rendering', () => {
    it('should render a label with text', () => {
      render(<Label>Email</Label>);

      expect(screen.getByText('Email')).toBeInTheDocument();
    });

    it('should render as a label element', () => {
      render(<Label htmlFor="email">Email</Label>);

      const label = screen.getByText('Email');
      expect(label.tagName).toBe('LABEL');
    });

    it('should apply default classes', () => {
      render(<Label>Default Label</Label>);

      const label = screen.getByText('Default Label');
      expect(label).toHaveClass('text-sm');
      expect(label).toHaveClass('font-medium');
      expect(label).toHaveClass('leading-none');
    });

    it('should apply custom className', () => {
      render(<Label className="custom-label">Custom</Label>);

      const label = screen.getByText('Custom');
      expect(label).toHaveClass('custom-label');
    });
  });

  describe('htmlFor attribute', () => {
    it('should associate with input using htmlFor', () => {
      render(
        <>
          <Label htmlFor="email-input">Email</Label>
          <input id="email-input" type="email" />
        </>
      );

      const label = screen.getByText('Email');
      const input = screen.getByRole('textbox');

      expect(label).toHaveAttribute('for', 'email-input');
      expect(input).toHaveAttribute('id', 'email-input');
    });

    it('should properly link label to input for accessibility', () => {
      render(
        <>
          <Label htmlFor="username">Username</Label>
          <input id="username" type="text" />
        </>
      );

      const input = screen.getByRole('textbox');
      // Clicking the label should focus the input
      expect(input).toHaveAttribute('id', 'username');
    });
  });

  describe('disabled state with peer', () => {
    it('should have peer-disabled styles', () => {
      render(<Label className="peer-disabled:opacity-50">Label</Label>);

      const label = screen.getByText('Label');
      expect(label).toHaveClass('peer-disabled:cursor-not-allowed');
      expect(label).toHaveClass('peer-disabled:opacity-50');
    });

    it('should apply disabled cursor not allowed class', () => {
      render(<Label>Label</Label>);

      const label = screen.getByText('Label');
      expect(label).toHaveClass('peer-disabled:cursor-not-allowed');
    });

    it('should apply disabled opacity class', () => {
      render(<Label>Label</Label>);

      const label = screen.getByText('Label');
      expect(label).toHaveClass('peer-disabled:opacity-70');
    });
  });

  describe('attributes', () => {
    it('should apply id attribute', () => {
      render(<Label id="label-1">Label</Label>);

      const label = screen.getByText('Label');
      expect(label).toHaveAttribute('id', 'label-1');
    });

    it('should apply data attributes', () => {
      render(<Label data-testid="test-label">Label</Label>);

      const label = screen.getByTestId('test-label');
      expect(label).toBeInTheDocument();
    });

    it('should apply title attribute', () => {
      render(<Label title="Label tooltip">Label</Label>);

      const label = screen.getByText('Label');
      expect(label).toHaveAttribute('title', 'Label tooltip');
    });

    it('should apply custom inline styles', () => {
      render(<Label style={{ color: 'red' }}>Red Label</Label>);

      const label = screen.getByText('Red Label');
      expect(label).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    });
  });

  describe('required field indication', () => {
    it('should render label with required indicator', () => {
      render(
        <Label htmlFor="email">
          Email <span className="text-destructive">*</span>
        </Label>
      );

      const label = screen.getByText('Email');
      const required = screen.getByText('*');

      expect(label).toBeInTheDocument();
      expect(required).toBeInTheDocument();
      expect(required).toHaveClass('text-destructive');
    });

    it('should render label with optional text', () => {
      render(
        <Label htmlFor="phone">
          Phone <span className="text-muted-foreground text-xs">(optional)</span>
        </Label>
      );

      const label = screen.getByText('Phone');
      const optional = screen.getByText('(optional)');

      expect(label).toBeInTheDocument();
      expect(optional).toBeInTheDocument();
      expect(optional).toHaveClass('text-muted-foreground');
    });
  });

  describe('forwardRef', () => {
    it('should forward ref to the label element', () => {
      const ref = vi.fn();
      render(<Label ref={ref}>Ref Label</Label>);

      expect(ref).toHaveBeenCalled();
      const firstCall = ref.mock.calls[0];
      expect(firstCall?.[0]).toBeInstanceOf(HTMLLabelElement);
    });

    it('should allow accessing label methods through ref', () => {
      const ref = React.createRef<HTMLLabelElement>();
      render(<Label ref={ref}>Label</Label>);

      expect(ref.current).toBeInstanceOf(HTMLLabelElement);
      // htmlFor may be an empty string by default
      expect(ref.current?.htmlFor).toBeFalsy();
    });
  });

  describe('accessibility', () => {
    it('should be properly associated with form controls', () => {
      render(
        <>
          <Label htmlFor="password">Password</Label>
          <input id="password" type="password" />
        </>
      );

      const input = screen.getByLabelText(/password/i);
      expect(input).toBeInTheDocument();
    });

    it('should provide accessible name for screen readers', () => {
      render(<Label htmlFor="search">Search</Label>);

      const label = screen.getByText('Search');
      expect(label).toHaveAttribute('for', 'search');
    });

    it('should work with aria-label on input when using label', () => {
      render(
        <>
          <Label htmlFor="email">Email Address</Label>
          <input id="email" type="email" aria-label="Email Address Input" />
        </>
      );

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-label', 'Email Address Input');
    });
  });

  describe('common use cases', () => {
    it('should render form label with description', () => {
      render(
        <div>
          <Label htmlFor="username">Username</Label>
          <p className="text-sm text-muted-foreground">Choose a unique username</p>
        </div>
      );

      expect(screen.getByText('Username')).toBeInTheDocument();
      expect(screen.getByText('Choose a unique username')).toBeInTheDocument();
    });

    it('should render multiple labels for a form', () => {
      render(
        <form>
          <Label htmlFor="firstName">First Name</Label>
          <input id="firstName" />
          <Label htmlFor="lastName">Last Name</Label>
          <input id="lastName" />
        </form>
      );

      expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    });

    it('should render label with icon', () => {
      render(
        <Label htmlFor="email">
          <span data-testid="icon">✉️</span> Email
        </Label>
      );

      const icon = screen.getByTestId('icon');
      const label = screen.getByText(/email/i);

      expect(icon).toBeInTheDocument();
      expect(label).toBeInTheDocument();
    });
  });

  describe('typography', () => {
    it('should apply text-sm class by default', () => {
      render(<Label>Small Text</Label>);

      const label = screen.getByText('Small Text');
      expect(label).toHaveClass('text-sm');
    });

    it('should apply font-medium class', () => {
      render(<Label>Medium Weight</Label>);

      const label = screen.getByText('Medium Weight');
      expect(label).toHaveClass('font-medium');
    });

    it('should apply leading-none class', () => {
      render(<Label>No Leading</Label>);

      const label = screen.getByText('No Leading');
      expect(label).toHaveClass('leading-none');
    });
  });
});
