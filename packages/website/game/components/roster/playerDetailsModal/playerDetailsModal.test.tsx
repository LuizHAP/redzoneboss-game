import type { OpenInjury } from '@endzone/league/repositories/injury/types';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { PlayerDetailsModal } from './playerDetailsModal';

import type { Player } from '@game/lib/roster/types';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const readPlayerDevelopment = vi.fn();
vi.mock('@game/server/actions/roster/readPlayerDevelopment', () => ({
  readPlayerDevelopment: (input: unknown) => readPlayerDevelopment(input),
}));

/**
 * Characterization tests for the roster status actions in PlayerDetailsModal.
 *
 * Added alongside wrapping `onClick={() => handleAction(...)}` so the async handler's
 * promise is explicitly voided instead of being returned into a void-typed prop. The
 * click must still reach onUpdateStatus with the same arguments and still close the
 * modal on success, so every assertion here holds identically before and after.
 */

const player: Player = {
  id: 'player-1',
  firstName: 'Tom',
  lastName: 'Brady',
  position: 'QB',
  number: 12,
  age: 40,
  height: 76,
  weight: 225,
  college: 'Michigan',
  experience: 20,
  overallRating: 95,
  salary: 25_000_000,
  contractYears: 2,
  status: 'active',
  isStarter: true,
  depthChartPosition: 1,
};

const onClose = vi.fn();
const onUpdateStatus = vi.fn();
const onRelease = vi.fn();

const HURT: OpenInjury = {
  id: 'i1',
  playerId: 'player-1',
  name: 'knee',
  weeksLeft: 5,
  seasonEnding: false,
  returnWeek: 9,
  irWeek: null,
  irWeeksLeft: null,
  canActivate: false,
  activateBlockedBy: null,
};

function renderModal(overrides: Partial<Player> = {}, injury?: OpenInjury) {
  return render(
    <PlayerDetailsModal
      player={{ ...player, ...overrides }}
      injury={injury}
      isOpen
      onClose={onClose}
      onUpdateStatus={onUpdateStatus}
      onRelease={onRelease}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  onUpdateStatus.mockResolvedValue(undefined);
  readPlayerDevelopment.mockResolvedValue({
    ok: true,
    data: {
      breakdown: {
        overallRating: 95,
        breakdown: [
          { attributeName: 'accuracy', value: 96, weight: 0.3, contribution: 28.8 },
          { attributeName: 'vision', value: 94, weight: 0.2, contribution: 18.8 },
        ],
      },
      predictions: [],
      potential: {
        currentOVR: 95,
        potential: {
          potentialCeiling: 95,
          potentialGrade: 'A',
          yearsToPeak: 0,
          developmentRisk: 'Low',
        },
        roomToGrow: 0,
      },
    },
  });
});

// Jordan Love's card read 85, and the analysis read Overall Rating 50 with every attribute at 50:
// the window made up attributes and sent them to the OVR calculator.
describe('OVR analysis', () => {
  it("shows the player's own analysis, with the card's OVR as the overall", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('tab', { name: /OVR Analysis/i }));

    const overall = await screen.findByText(
      (_, element) => element?.textContent === 'Overall Rating: 95' && element.tagName !== 'SPAN'
    );
    expect(overall).toBeInTheDocument();
    expect(screen.getByText(/accuracy/i)).toBeInTheDocument();
    expect(readPlayerDevelopment).toHaveBeenCalledWith({ playerId: 'player-1' });
  });
});

describe('status actions', () => {
  it('offers the bench action for a healthy player and no IR action', () => {
    renderModal();

    expect(screen.getByRole('button', { name: /Bench Player/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Place on IR/i })).not.toBeInTheDocument();
  });

  it('offers the bench and IR actions for a hurt player', () => {
    renderModal({}, HURT);

    expect(screen.getByRole('button', { name: /Bench Player/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Place on IR/i })).toBeInTheDocument();
    expect(screen.getByText(/Injured for .+: Place on IR is available\./)).toBeVisible();
  });

  it('sends the chosen status to onUpdateStatus', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: /Bench Player/i }));

    await waitFor(() => {
      expect(onUpdateStatus).toHaveBeenCalledWith('player-1', 'inactive');
    });
  });

  it('sends injured_reserve for the IR action', async () => {
    const user = userEvent.setup();
    renderModal({}, HURT);

    await user.click(screen.getByRole('button', { name: /Place on IR/i }));

    await waitFor(() => {
      expect(onUpdateStatus).toHaveBeenCalledWith('player-1', 'injured_reserve');
    });
  });

  it('closes the modal once the update resolves', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: /Bench Player/i }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the modal open and shows the reason when the update rejects', async () => {
    onUpdateStatus.mockRejectedValue(new Error('roster limit reached'));
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: /Bench Player/i }));

    await waitFor(() => {
      expect(screen.getByText('roster limit reached')).toBeInTheDocument();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not surface an unhandled rejection to the click handler', async () => {
    onUpdateStatus.mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    renderModal();

    // The wrapper voids the promise; the rejection is handled inside handleAction.
    await expect(
      user.click(screen.getByRole('button', { name: /Bench Player/i }))
    ).resolves.not.toThrow();
  });
});

describe('releasing', () => {
  it.each([
    ['active', 'Cut Player'],
    ['practice_squad', 'Release'],
  ] as const)(
    'hands a %s player to the release confirmation instead of changing his status',
    async (status, label) => {
      const user = userEvent.setup();
      renderModal({ status });

      await user.click(screen.getByRole('button', { name: new RegExp(`^${label}$`, 'i') }));

      expect(onRelease).toHaveBeenCalledWith(expect.objectContaining({ id: 'player-1', status }));
      expect(onUpdateStatus).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    }
  );
});

describe('renders nothing without a player', () => {
  it('returns null when player is null', () => {
    const { container } = render(
      <PlayerDetailsModal
        player={null}
        isOpen
        onClose={onClose}
        onUpdateStatus={onUpdateStatus}
        onRelease={onRelease}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the player's photo in the header, or his number when he has none", () => {
    const { unmount } = renderModal({
      photoUrl: 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123',
    });

    expect(screen.getByRole('img', { name: 'Tom Brady' })).toHaveAttribute(
      'src',
      expect.stringContaining('w_192,h_192')
    );
    unmount();

    renderModal({ photoUrl: null });

    expect(screen.queryByRole('img', { name: 'Tom Brady' })).not.toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
