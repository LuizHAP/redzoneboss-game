/**
 * BroadcastHeader Component Tests
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { BroadcastHeader } from './broadcastHeader';

describe('BroadcastHeader', () => {
  const defaultProps = {
    isLive: false,
    showField: false,
    isMuted: false,
    onToggleField: vi.fn(),
    onToggleMute: vi.fn(),
    onToggleFullscreen: vi.fn(),
  };

  it('renders the broadcast branding', () => {
    render(<BroadcastHeader {...defaultProps} />);

    expect(screen.getByText('REDZONE BOSS LIVE')).toBeInTheDocument();
  });

  it('shows the LIVE badge when the game is live', () => {
    render(<BroadcastHeader {...defaultProps} isLive={true} />);

    expect(screen.getByText('LIVE')).toBeInTheDocument();
  });

  it('hides the LIVE badge when the game is not live', () => {
    render(<BroadcastHeader {...defaultProps} isLive={false} />);

    expect(screen.queryByText('LIVE')).not.toBeInTheDocument();
  });

  it('labels the field toggle by current state', () => {
    const { rerender } = render(<BroadcastHeader {...defaultProps} showField={false} />);
    expect(screen.getByTitle('Show field')).toBeInTheDocument();

    rerender(<BroadcastHeader {...defaultProps} showField={true} />);
    expect(screen.getByTitle('Hide field')).toBeInTheDocument();
  });

  it('calls onToggleField when the field button is clicked', () => {
    const onToggleField = vi.fn();
    render(<BroadcastHeader {...defaultProps} onToggleField={onToggleField} />);

    fireEvent.click(screen.getByTitle('Show field'));

    expect(onToggleField).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleMute and onToggleFullscreen from their buttons', () => {
    const onToggleMute = vi.fn();
    const onToggleFullscreen = vi.fn();
    const { container } = render(
      <BroadcastHeader
        {...defaultProps}
        onToggleMute={onToggleMute}
        onToggleFullscreen={onToggleFullscreen}
      />
    );

    fireEvent.click(container.querySelector('.lucide-volume2')!.closest('button')!);
    fireEvent.click(container.querySelector('.lucide-maximize2')!.closest('button')!);

    expect(onToggleMute).toHaveBeenCalledTimes(1);
    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);
  });

  it('swaps to the muted icon when isMuted is true', () => {
    const { container } = render(<BroadcastHeader {...defaultProps} isMuted={true} />);

    expect(container.querySelector('.lucide-volume-x')).toBeInTheDocument();
    expect(container.querySelector('.lucide-volume2')).not.toBeInTheDocument();
  });
});
