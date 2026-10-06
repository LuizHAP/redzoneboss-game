import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PlayErrorBanner } from './playErrorBanner';

describe('PlayErrorBanner', () => {
  it('says why the game is paused and lets the user try again', () => {
    const onRetry = vi.fn();
    render(<PlayErrorBanner message="Could not reach the server" onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the server');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
