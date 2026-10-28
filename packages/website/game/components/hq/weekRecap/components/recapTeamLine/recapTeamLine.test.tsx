import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecapTeamLine } from './recapTeamLine';

import { makeHubGame } from '@game/__tests__/mocks/hubSnapshot';

describe('RecapTeamLine', () => {
  it('shows a tie with the score and the opponent', () => {
    render(
      <RecapTeamLine
        recap={{ teamGame: makeHubGame(7, 'NO', 'GB', 'completed', [17, 17]), offReason: null }}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('T')).toBeInTheDocument();
    expect(screen.getByText('17–17')).toBeInTheDocument();
    expect(screen.getByText('New Orleans Saints')).toBeInTheDocument();
  });

  it('names the opponent by its nickname on a phone and in full from sm up', () => {
    render(
      <RecapTeamLine
        recap={{ teamGame: makeHubGame(2, 'GB', 'CHI', 'completed', [13, 23]), offReason: null }}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('Bears')).toHaveClass('sm:hidden');
    expect(screen.getByText('Chicago Bears')).toHaveClass('hidden', 'sm:inline');
  });
});
