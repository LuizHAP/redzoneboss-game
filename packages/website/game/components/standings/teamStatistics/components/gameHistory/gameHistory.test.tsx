import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GameHistory } from './gameHistory';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const team = {
  id: 'kc',
  name: 'Chiefs',
  city: 'Kansas City',
  abbreviation: 'KC',
  conference: 'AFC',
  division: 'West',
  primaryColor: '#e31837',
  secondaryColor: '#ffb81c',
};

describe('GameHistory', () => {
  it("shows the opponent's logo next to its abbreviation", () => {
    render(
      <GameHistory
        team={team}
        games={[
          {
            id: 'g1',
            week: 1,
            status: 'completed',
            isHomeGame: true,
            opponentName: 'Raiders',
            opponentAbbr: 'LV',
            opponent: teamMarkForTest('LV', '/logos/lv.png'),
            teamScore: 24,
            opponentScore: 21,
            playCount: 0,
          },
        ]}
        plays={null}
        selectedGameId={null}
        isLoadingPlays={false}
      />
    );

    expect(screen.getByRole('img', { name: 'LV Team' }).tagName).toBe('IMG');
    expect(screen.getByText('LV')).toBeInTheDocument();
  });
});
