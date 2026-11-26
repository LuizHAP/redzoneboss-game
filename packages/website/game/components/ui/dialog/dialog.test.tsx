/**
 * Dialog Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';

describe('Dialog Component', () => {
  it('should render dialog when open', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Test Dialog</DialogTitle>
          <DialogDescription>Test Description</DialogDescription>
          <div>Dialog Content</div>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Test Dialog')).toBeInTheDocument();
    expect(screen.getByText('Test Description')).toBeInTheDocument();
    expect(screen.getByText('Dialog Content')).toBeInTheDocument();
  });

  it('gives the close button a 44px touch area around its 16px icon', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Test Dialog</DialogTitle>
          <DialogDescription>Test Description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('after:-inset-3.5');
  });

  it('should not render dialog when closed', () => {
    render(
      <Dialog open={false}>
        <DialogContent>
          <DialogTitle>Test Dialog</DialogTitle>
        </DialogContent>
      </Dialog>
    );

    expect(screen.queryByText('Test Dialog')).not.toBeInTheDocument();
  });

  it('should render dialog with header', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Header Title</DialogTitle>
            <DialogDescription>Header Description</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Header Title')).toBeInTheDocument();
    expect(screen.getByText('Header Description')).toBeInTheDocument();
  });

  it('should render dialog with footer', () => {
    render(
      <Dialog open>
        <DialogContent>
          <div>Content</div>
          <DialogFooter>
            <button>Cancel</button>
            <button>Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Confirm')).toBeInTheDocument();
  });

  it('should apply custom className to DialogContent', () => {
    render(
      <Dialog open>
        <DialogContent className="custom-class">
          <div>Content</div>
        </DialogContent>
      </Dialog>
    );

    const content = screen.getByText('Content').closest('.custom-class');
    expect(content).toBeInTheDocument();
  });

  it('should apply custom className to DialogHeader', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader className="custom-header">
            <DialogTitle>Test</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    const header = screen.getByText('Test').closest('.custom-header');
    expect(header).toBeInTheDocument();
  });

  it('should apply custom className to DialogFooter', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogFooter className="custom-footer">
            <button>Button</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );

    const footer = screen.getByText('Button').closest('.custom-footer');
    expect(footer).toBeInTheDocument();
  });

  it('should apply custom className to DialogTitle', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle className="custom-title">Test Title</DialogTitle>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Test Title')).toHaveClass('custom-title');
  });

  it('should apply custom className to DialogDescription', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogDescription className="custom-description">Description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Description')).toHaveClass('custom-description');
  });

  it('should have close button with screen reader text', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Test</DialogTitle>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Close')).toBeInTheDocument();
  });

  it('should render with all components together', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Dialog</DialogTitle>
            <DialogDescription>This is a complete dialog</DialogDescription>
          </DialogHeader>
          <div>Main content goes here</div>
          <DialogFooter>
            <button type="button">Cancel</button>
            <button type="button">Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Complete Dialog')).toBeInTheDocument();
    expect(screen.getByText('This is a complete dialog')).toBeInTheDocument();
    expect(screen.getByText('Main content goes here')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Confirm')).toBeInTheDocument();
  });

  it('should render trigger button when DialogTrigger is used', () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <button type="button">Open Dialog</button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Dialog</DialogTitle>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText('Open Dialog')).toBeInTheDocument();
  });
});
