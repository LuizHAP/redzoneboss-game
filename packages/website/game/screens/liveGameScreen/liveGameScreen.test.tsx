import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { LiveGameScreen } from './liveGameScreen';

import { freshGame } from '@game/__tests__/mocks/gameActions';
import type { LiveGameBroadcastProps } from '@game/components/liveGameUi/types';
import type { TeamInfo } from '@game/lib/gamePlay/types';

const broadcast = vi.fn();

// The live broadcast tree owns the simulation engine; stub it out so only what the screen hands it
// is under test.
vi.mock('@game/components/liveGameUi/liveGameBroadcast', () => ({
  LiveGameBroadcast: (props: LiveGameBroadcastProps) => {
    broadcast(props);
    return <div data-testid="live-game-broadcast" />;
  },
}));

const team = (id: string, name: string): TeamInfo => ({
  id,
  name,
  city: 'City',
  abbreviation: name.slice(0, 3).toUpperCase(),
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  standings: { wins: 2, losses: 1, ties: 0 },
});

const page = {
  gameId: 'game-1',
  homeTeam: team('team-gb', 'Packers'),
  awayTeam: team('team-chi', 'Bears'),
  stadium: { id: 'stadium-1', name: 'Lambeau Field', city: 'Green Bay' },
  userTeamId: 'team-gb',
  initialization: freshGame,
  guidedGame: 'due' as const,
};

describe('the live game screen', () => {
  it('opens the broadcast with the game the page read and the player as its team', () => {
    render(<LiveGameScreen {...page} />);

    expect(screen.getByTestId('live-game-broadcast')).toBeInTheDocument();
    expect(broadcast).toHaveBeenLastCalledWith(
      expect.objectContaining({
        gameId: 'game-1',
        homeTeam: page.homeTeam,
        awayTeam: page.awayTeam,
        stadium: page.stadium,
        userTeamId: 'team-gb',
        initialization: freshGame,
        guidedGame: 'due',
      })
    );
  });

  // The week's advance after the game refreshes the page: new objects would start the game over.
  it('keeps the game it opened with when the page hands it new objects', () => {
    const { rerender } = render(<LiveGameScreen {...page} />);

    rerender(
      <LiveGameScreen
        {...page}
        homeTeam={{ ...page.homeTeam }}
        initialization={{ ...freshGame, currentWeek: 2 }}
        guidedGame="done"
      />
    );

    const latest = broadcast.mock.lastCall?.[0] as LiveGameBroadcastProps;
    expect(latest.homeTeam).toBe(page.homeTeam);
    expect(latest.initialization).toBe(freshGame);
    expect(latest.guidedGame).toBe('due');
  });
});
