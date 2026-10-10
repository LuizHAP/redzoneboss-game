/**
 * Input Component Tests
 *
 * Unit tests for the Input component.
 */

import { render, screen, fireEvent } from '@testing-library/react';
import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';

import { Input } from './input';

describe('Input Component', () => {
  describe('rendering', () => {
    it('should render an input element', () => {
      render(<Input />);

      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should apply default classes', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('h-10');
      expect(input).toHaveClass('w-full');
      expect(input).toHaveClass('rounded-md');
      expect(input).toHaveClass('border');
    });

    it('should apply custom className', () => {
      render(<Input className="custom-input" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('custom-input');
    });

    it('should render with placeholder', () => {
      render(<Input placeholder="Enter text" />);

      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('should render with default value', () => {
      render(<Input defaultValue="Default value" />);

      const input = screen.getByRole('textbox') as HTMLInputElement;
      expect(input.value).toBe('Default value');
    });

    it('should render with value (controlled)', () => {
      render(<Input value="Controlled value" readOnly />);

      const input = screen.getByRole('textbox') as HTMLInputElement;
      expect(input.value).toBe('Controlled value');
    });
  });

  describe('types', () => {
    it('should render as text input by default', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should render as password input', () => {
      render(<Input type="password" data-testid="password-input" />);

      const input = screen.getByTestId('password-input');
      expect(input).toHaveAttribute('type', 'password');
    });

    it('should render as email input', () => {
      render(<Input type="email" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'email');
    });

    it('should render as number input', () => {
      render(<Input type="number" />);

      const input = screen.getByRole('spinbutton');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'number');
    });

    it('should render as date input', () => {
      render(<Input type="date" data-testid="date-input" />);

      const input = screen.getByTestId('date-input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'date');
    });
  });

  describe('states', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Input disabled />);

      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
      expect(input).toHaveClass('disabled:cursor-not-allowed');
      expect(input).toHaveClass('disabled:opacity-50');
    });

    it('should be required when required prop is true', () => {
      render(<Input required />);

      const input = screen.getByRole('textbox');
      expect(input).toBeRequired();
    });

    it('should have focus ring on focus', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('focus-visible:ring-2');
      expect(input).toHaveClass('focus-visible:ring-ring');
    });
  });

  describe('events', () => {
    it('should call onChange when value changes', () => {
      const handleChange = vi.fn();
      render(<Input onChange={handleChange} />);

      const input = screen.getByRole('textbox') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'new value' } });

      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('should call onFocus when input is focused', () => {
      const handleFocus = vi.fn();
      render(<Input onFocus={handleFocus} />);

      const input = screen.getByRole('textbox');
      fireEvent.focus(input);

      expect(handleFocus).toHaveBeenCalledTimes(1);
    });

    it('should call onBlur when input loses focus', () => {
      const handleBlur = vi.fn();
      render(<Input onBlur={handleBlur} />);

      const input = screen.getByRole('textbox');
      fireEvent.blur(input);

      expect(handleBlur).toHaveBeenCalledTimes(1);
    });

    it('should update value on user input (uncontrolled)', () => {
      render(<Input />);

      const input = screen.getByRole('textbox') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'user input' } });

      expect(input.value).toBe('user input');
    });
  });

  describe('attributes', () => {
    it('should apply name attribute', () => {
      render(<Input name="test-input" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('name', 'test-input');
    });

    it('should apply id attribute', () => {
      render(<Input id="test-id" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('id', 'test-id');
    });

    it('should apply min and max for number input', () => {
      render(<Input type="number" min={0} max={100} />);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('min', '0');
      expect(input).toHaveAttribute('max', '100');
    });

    it('should apply step for number input', () => {
      render(<Input type="number" step={0.01} />);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('step', '0.01');
    });

    it('should apply autocomplete attribute', () => {
      render(<Input autoComplete="off" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('autocomplete', 'off');
    });
  });

  describe('forwardRef', () => {
    it('should forward ref to the input element', () => {
      const ref = vi.fn();
      render(<Input ref={ref} />);

      expect(ref).toHaveBeenCalled();
      const firstCall = ref.mock.calls[0];
      expect(firstCall?.[0]).toBeInstanceOf(HTMLInputElement);
    });

    it('should allow accessing input methods through ref', () => {
      let ref: React.RefObject<HTMLInputElement | null> | null = null;
      ref = React.createRef<HTMLInputElement>();

      render(<Input ref={ref} defaultValue="test" />);

      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current?.value).toBe('test');

      if (ref.current) {
        ref.current.focus();
        expect(document.activeElement).toBe(ref.current);
      }
    });
  });
});
