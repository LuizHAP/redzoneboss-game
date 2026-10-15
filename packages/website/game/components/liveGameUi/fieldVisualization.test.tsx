import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FieldVisualization } from './fieldVisualization';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#123456',
  secondaryColor: '#654321',
});

const field = (props: { isHomePossession: boolean; lineOfScrimmage: number; quarter?: number }) =>
  render(
    <FieldVisualization
      lineOfScrimmage={props.lineOfScrimmage}
      firstDownMarker={props.lineOfScrimmage + 10}
      homeTeam={team('HOM')}
      awayTeam={team('AWY')}
      isHomePossession={props.isHomePossession}
      down={1}
      distance={10}
      quarter={props.quarter ?? 1}
    />
  );

// The line of scrimmage is the offense's own, but the away team's spot was read as the home
// team's: away at its own 25 showed "Opp 25", and the first-down marker vanished whenever the
// offense attacked to the left.
describe('FieldVisualization', () => {
  it('labels the ball from the side of the team that has it', () => {
    field({ isHomePossession: false, lineOfScrimmage: 25 });
    expect(screen.getByText('Own 25')).toBeInTheDocument();
    expect(screen.getByText('(75 yards to end zone)')).toBeInTheDocument();
  });

  it('shows the first-down marker whichever way the offense attacks', () => {
    field({ isHomePossession: false, lineOfScrimmage: 25, quarter: 1 });
    expect(screen.getByText('1st')).toBeInTheDocument();
  });
});
