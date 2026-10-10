/**
 * Alert Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { Alert, AlertTitle, AlertDescription } from './alert';

describe('Alert Component', () => {
  it('should render alert with default variant', () => {
    render(<Alert>Default alert</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Default alert');
  });

  it('should render alert with destructive variant', () => {
    render(<Alert variant="destructive">Error message</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Error message');
    expect(alert).toHaveClass('text-destructive');
  });

  it('should render alert with success variant', () => {
    render(<Alert variant="success">Success message</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Success message');
    expect(alert).toHaveClass('text-accent');
  });

  it('should render alert with warning variant', () => {
    render(<Alert variant="warning">Warning message</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Warning message');
    expect(alert).toHaveClass('text-yellow-600');
  });

  it('should render alert with title and description', () => {
    render(
      <Alert>
        <AlertTitle>Warning</AlertTitle>
        <AlertDescription>This is a warning message</AlertDescription>
      </Alert>
    );

    expect(screen.getByText('Warning')).toBeInTheDocument();
    expect(screen.getByText('This is a warning message')).toBeInTheDocument();
  });

  it('should apply custom className to alert', () => {
    render(<Alert className="custom-class">Custom alert</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('custom-class');
  });

  it('should apply custom className to title', () => {
    render(
      <Alert>
        <AlertTitle className="custom-title">Title</AlertTitle>
        <AlertDescription>Description</AlertDescription>
      </Alert>
    );

    expect(screen.getByText('Title')).toHaveClass('custom-title');
  });

  it('should apply custom className to description', () => {
    render(
      <Alert>
        <AlertTitle>Title</AlertTitle>
        <AlertDescription className="custom-description">Description</AlertDescription>
      </Alert>
    );

    expect(screen.getByText('Description')).toHaveClass('custom-description');
  });

  it('should render alert with icon', () => {
    render(
      <Alert>
        <svg data-testid="alert-icon">
          <circle cx="12" cy="12" r="10" />
        </svg>
        <AlertDescription>Alert with icon</AlertDescription>
      </Alert>
    );

    expect(screen.getByTestId('alert-icon')).toBeInTheDocument();
  });

  it('should render multiple alerts', () => {
    render(
      <>
        <Alert variant="default">Default</Alert>
        <Alert variant="destructive">Error</Alert>
        <Alert variant="success">Success</Alert>
      </>
    );

    expect(screen.getAllByRole('alert')).toHaveLength(3);
  });

  it('should have proper role attribute', () => {
    render(<Alert>Alert message</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('role', 'alert');
  });
});
