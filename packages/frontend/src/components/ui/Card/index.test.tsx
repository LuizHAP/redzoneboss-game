/**
 * Card Component Tests
 *
 * Unit tests for the Card component and its sub-components.
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from './index';

describe('Card Components', () => {
  describe('Card', () => {
    it('should render a card with children', () => {
      render(<Card>Card content</Card>);

      expect(screen.getByText('Card content')).toBeInTheDocument();
    });

    it('should apply default classes', () => {
      render(<Card>Card content</Card>);

      const card = screen.getByText('Card content');
      expect(card).toHaveClass('rounded-lg');
      expect(card).toHaveClass('border');
      expect(card).toHaveClass('bg-card');
      expect(card).toHaveClass('shadow-sm');
    });

    it('should apply custom className', () => {
      render(<Card className="custom-class">Card content</Card>);

      const card = screen.getByText('Card content');
      expect(card).toHaveClass('custom-class');
    });

    it('should forward ref to the div element', () => {
      const ref = vi.fn();
      render(<Card ref={ref}>Card content</Card>);

      expect(ref).toHaveBeenCalled();
    });
  });

  describe('CardHeader', () => {
    it('should render header with children', () => {
      render(<CardHeader>Header content</CardHeader>);

      expect(screen.getByText('Header content')).toBeInTheDocument();
    });

    it('should apply default header classes', () => {
      render(<CardHeader>Header content</CardHeader>);

      const header = screen.getByText('Header content');
      expect(header).toHaveClass('flex');
      expect(header).toHaveClass('flex-col');
      expect(header).toHaveClass('p-6');
    });

    it('should apply custom className', () => {
      render(<CardHeader className="custom-header">Header</CardHeader>);

      const header = screen.getByText('Header');
      expect(header).toHaveClass('custom-header');
    });
  });

  describe('CardTitle', () => {
    it('should render title with text', () => {
      render(<CardTitle>Card Title</CardTitle>);

      expect(screen.getByText('Card Title')).toBeInTheDocument();
    });

    it('should render as h3 element', () => {
      render(<CardTitle>Card Title</CardTitle>);

      const title = screen.getByText('Card Title');
      expect(title.tagName).toBe('H3');
    });

    it('should apply default title classes', () => {
      render(<CardTitle>Card Title</CardTitle>);

      const title = screen.getByText('Card Title');
      expect(title).toHaveClass('text-2xl');
      expect(title).toHaveClass('font-semibold');
    });

    it('should apply custom className', () => {
      render(<CardTitle className="custom-title">Card Title</CardTitle>);

      const title = screen.getByText('Card Title');
      expect(title).toHaveClass('custom-title');
    });
  });

  describe('CardDescription', () => {
    it('should render description with text', () => {
      render(<CardDescription>Card description</CardDescription>);

      expect(screen.getByText('Card description')).toBeInTheDocument();
    });

    it('should render as p element', () => {
      render(<CardDescription>Card description</CardDescription>);

      const description = screen.getByText('Card description');
      expect(description.tagName).toBe('P');
    });

    it('should apply default description classes', () => {
      render(<CardDescription>Card description</CardDescription>);

      const description = screen.getByText('Card description');
      expect(description).toHaveClass('text-sm');
      expect(description).toHaveClass('text-muted-foreground');
    });

    it('should apply custom className', () => {
      render(<CardDescription className="custom-desc">Card description</CardDescription>);

      const description = screen.getByText('Card description');
      expect(description).toHaveClass('custom-desc');
    });
  });

  describe('CardContent', () => {
    it('should render content with children', () => {
      render(<CardContent>Content goes here</CardContent>);

      expect(screen.getByText('Content goes here')).toBeInTheDocument();
    });

    it('should apply default content classes', () => {
      render(<CardContent>Content goes here</CardContent>);

      const content = screen.getByText('Content goes here');
      expect(content).toHaveClass('p-6');
      expect(content).toHaveClass('pt-0');
    });

    it('should apply custom className', () => {
      render(<CardContent className="custom-content">Content</CardContent>);

      const content = screen.getByText('Content');
      expect(content).toHaveClass('custom-content');
    });
  });

  describe('CardFooter', () => {
    it('should render footer with children', () => {
      render(<CardFooter>Footer content</CardFooter>);

      expect(screen.getByText('Footer content')).toBeInTheDocument();
    });

    it('should apply default footer classes', () => {
      render(<CardFooter>Footer content</CardFooter>);

      const footer = screen.getByText('Footer content');
      expect(footer).toHaveClass('flex');
      expect(footer).toHaveClass('items-center');
      expect(footer).toHaveClass('p-6');
      expect(footer).toHaveClass('pt-0');
    });

    it('should apply custom className', () => {
      render(<CardFooter className="custom-footer">Footer</CardFooter>);

      const footer = screen.getByText('Footer');
      expect(footer).toHaveClass('custom-footer');
    });
  });

  describe('Complete Card Layout', () => {
    it('should render a complete card with all components', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Test Card</CardTitle>
            <CardDescription>This is a test card</CardDescription>
          </CardHeader>
          <CardContent>
            <p>Card content goes here</p>
          </CardContent>
          <CardFooter>
            <button>Action</button>
          </CardFooter>
        </Card>
      );

      expect(screen.getByText('Test Card')).toBeInTheDocument();
      expect(screen.getByText('This is a test card')).toBeInTheDocument();
      expect(screen.getByText('Card content goes here')).toBeInTheDocument();
      expect(screen.getByText('Action')).toBeInTheDocument();
    });

    it('should render multiple cards with different content', () => {
      render(
        <>
          <Card>
            <CardHeader>
              <CardTitle>First Card</CardTitle>
            </CardHeader>
            <CardContent>First content</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Second Card</CardTitle>
            </CardHeader>
            <CardContent>Second content</CardContent>
          </Card>
        </>
      );

      expect(screen.getByText('First Card')).toBeInTheDocument();
      expect(screen.getByText('Second Card')).toBeInTheDocument();
      expect(screen.getByText('First content')).toBeInTheDocument();
      expect(screen.getByText('Second content')).toBeInTheDocument();
    });
  });
});
