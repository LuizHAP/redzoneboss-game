import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TeamStatistics } from './teamStatistics';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const team = {
  id: 'team-cin',
  name: 'Bengals',
  city: 'Cincinnati',
  abbreviation: 'CIN',
  conference: 'AFC',
  division: 'North',
  primaryColor: '#FB4F14',
  secondaryColor: '#000000',
};

const game = {
  status: 'completed',
  isHomeGame: true,
  opponentName: 'Browns',
  opponentAbbr: 'CLE',
  opponent: teamMarkForTest('CLE'),
  teamScore: 24,
  opponentScore: 17,
};

describe("a team's game history", () => {
  it('shows a past game without plays by its result only, with no way to open its plays', () => {
    render(
      <TeamStatistics
        team={team}
        seasonStats={null}
        aggregateStats={null}
        games={[
          { ...game, id: 'played-live', week: 1, playCount: 142 },
          { ...game, id: 'played-elsewhere', week: 2, playCount: 0 },
        ]}
      />
    );

    expect(screen.getByRole('button', { name: /Week 1.*142 plays/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Week 2/ })).toBeNull();
    expect(screen.getByText('Week 2').closest('li')).toHaveTextContent(/^W.*Week 2.*CLE.*24-17/);
    expect(screen.queryByText('No plays')).toBeNull();
  });
});
