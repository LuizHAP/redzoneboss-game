import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BroadcastControls } from './broadcastControls';
import type { BroadcastControlsProps } from '../../types';

const base: BroadcastControlsProps = {
  isPlaying: true,
  isPaused: false,
  isLoading: false,
  isGameOver: false,
  inCeremony: false,
  speed: 'fast',
  onStart: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
  onSpeedChange: vi.fn(),
  onOpenMenu: vi.fn(),
};

describe('BroadcastControls menu button', () => {
  it('shows MENU outside the ceremony and the final', () => {
    render(<BroadcastControls {...base} />);

    expect(screen.getByTestId('open-menu-button')).toHaveTextContent('MENU');
  });

  it('opens the menu on a click', () => {
    const onOpenMenu = vi.fn();
    render(<BroadcastControls {...base} onOpenMenu={onOpenMenu} />);

    fireEvent.click(screen.getByTestId('open-menu-button'));

    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });

  it('has a 44 px target on a phone', () => {
    render(<BroadcastControls {...base} />);

    expect(screen.getByTestId('open-menu-button')).toHaveClass('max-sm:h-11');
  });

  it('is hidden in the ceremony and in the final', () => {
    const { rerender } = render(<BroadcastControls {...base} inCeremony />);
    expect(screen.queryByTestId('open-menu-button')).not.toBeInTheDocument();

    rerender(<BroadcastControls {...base} isGameOver />);
    expect(screen.queryByTestId('open-menu-button')).not.toBeInTheDocument();
  });

  it('is absent when no handler is given', () => {
    const { onOpenMenu: _omitted, ...withoutMenu } = base;
    render(<BroadcastControls {...withoutMenu} />);

    expect(screen.queryByTestId('open-menu-button')).not.toBeInTheDocument();
  });
});
