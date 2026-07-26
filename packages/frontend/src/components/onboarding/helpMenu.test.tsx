import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { HelpMenu } from './helpMenu';

/**
 * Characterization tests for HelpMenu.
 *
 * Added alongside putting `void` in front of the two `navigate()` calls
 * (handleViewGuide and handleReplayTutorial). Navigation targets and ordering must be
 * unchanged, so every assertion here holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

const resetTutorial = vi.fn();
const startTutorial = vi.fn();
vi.mock('@/lib/onboarding', () => ({
  useOnboarding: () => ({ resetTutorial, startTutorial }),
}));

async function openMenu() {
  const user = userEvent.setup();
  render(<HelpMenu />);
  await user.click(screen.getByRole('button', { name: 'Help menu' }));
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  resetTutorial.mockResolvedValue(undefined);
});

describe('menu toggle', () => {
  it('is collapsed until the help button is clicked', () => {
    render(<HelpMenu />);

    expect(screen.queryByText('Quick Start Guide')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help menu' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('reveals the menu items on click', async () => {
    await openMenu();

    expect(screen.getByText('Quick Start Guide')).toBeInTheDocument();
    expect(screen.getByText('Replay Tutorial')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help menu' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });
});

describe('Quick Start Guide', () => {
  it('navigates to /help and closes the menu', async () => {
    const user = await openMenu();

    await user.click(screen.getByText('Quick Start Guide'));

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/help' });
    expect(screen.queryByText('Quick Start Guide')).not.toBeInTheDocument();
  });
});

describe('Replay Tutorial', () => {
  it('resets the tutorial then navigates to the dashboard', async () => {
    const user = await openMenu();

    await user.click(screen.getByText('Replay Tutorial'));

    await waitFor(() => {
      expect(resetTutorial).toHaveBeenCalledTimes(1);
    });
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
  });

  it('starts the franchise-selection tutorial after the navigation delay', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<HelpMenu />);
    await user.click(screen.getByRole('button', { name: 'Help menu' }));

    await user.click(screen.getByText('Replay Tutorial'));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' });
    });
    expect(startTutorial).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(500);

    expect(startTutorial).toHaveBeenCalledWith('franchise-selection');
    vi.useRealTimers();
  });

  it('does not navigate when resetting the tutorial fails', async () => {
    resetTutorial.mockRejectedValue(new Error('reset exploded'));
    const user = await openMenu();

    await user.click(screen.getByText('Replay Tutorial'));

    await waitFor(() => {
      expect(resetTutorial).toHaveBeenCalledTimes(1);
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    // The failure is swallowed and the button returns to its idle label.
    expect(screen.getByText('Replay Tutorial')).toBeInTheDocument();
  });
});
