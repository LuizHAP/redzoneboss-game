import type { OpenInjury } from '@endzone/league/repositories/injury/types';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayerInjurySection } from './playerInjurySection';

const injury: OpenInjury = {
  id: 'i1',
  playerId: 'p1',
  name: 'hamstring',
  weeksLeft: 5,
  seasonEnding: false,
  returnWeek: 9,
  irWeek: null,
  irWeeksLeft: null,
  canActivate: false,
  activateBlockedBy: '5 weeks left on the injury',
};

describe('PlayerInjurySection', () => {
  it('shows the injury, the weeks left and the expected week back', () => {
    render(<PlayerInjurySection injury={injury} />);

    expect(screen.getByText('Hamstring')).toBeInTheDocument();
    expect(screen.getByText('Weeks left').nextSibling).toHaveTextContent('5');
    expect(screen.getByText('Week 9')).toBeInTheDocument();
  });

  it('shows a season-ending injury as out for the season, back next season', () => {
    render(
      <PlayerInjurySection
        injury={{ ...injury, name: 'torn ACL', seasonEnding: true, weeksLeft: 0, returnWeek: null }}
      />
    );

    expect(screen.getByText('Out for the season')).toBeInTheDocument();
    expect(screen.getByText('Next season')).toBeInTheDocument();
    expect(screen.getByText('Torn ACL')).toBeInTheDocument();
  });
});
