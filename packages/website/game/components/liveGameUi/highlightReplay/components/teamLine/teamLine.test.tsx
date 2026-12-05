import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TeamLine } from './teamLine';

import type { TeamSide } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';

const packers: TeamInfo = {
  id: 'gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#ffb612',
  logoUrl: 'https://cdn.example/gb.png',
};
const jets: TeamInfo = {
  id: 'nyj',
  name: 'Jets',
  city: 'New York',
  abbreviation: 'NYJ',
  primaryColor: '#125740',
  secondaryColor: '#000000',
};
const teamOf = (side: TeamSide) => (side === 'home' ? packers : jets);

describe('TeamLine', () => {
  it('renders text parts as text', () => {
    render(<TeamLine parts={['+25 YARDS']} teamOf={teamOf} />);
    expect(screen.getByText('+25 YARDS')).toBeInTheDocument();
  });

  it("draws a team's logo with its full name when it has one", () => {
    render(<TeamLine parts={[{ team: 'home' }, ' +25 YARDS']} teamOf={teamOf} />);
    expect(screen.getByAltText('Green Bay Packers')).toHaveAttribute(
      'data-testid',
      'team-line-logo'
    );
    expect(screen.queryByText('GB')).not.toBeInTheDocument();
    expect(screen.getByText('+25 YARDS')).toBeInTheDocument();
  });

  it('writes the abbreviation for a team without a logo', () => {
    render(<TeamLine parts={[{ team: 'away' }, ' · 2-YD RUN']} teamOf={teamOf} />);
    expect(screen.getByText(/NYJ/)).toBeInTheDocument();
    expect(screen.queryByTestId('team-line-logo')).not.toBeInTheDocument();
  });

  it('falls back to the abbreviation when the logo fails to load', () => {
    render(<TeamLine parts={[{ team: 'home' }]} teamOf={teamOf} />);
    fireEvent.error(screen.getByTestId('team-line-logo'));
    expect(screen.queryByTestId('team-line-logo')).not.toBeInTheDocument();
    expect(screen.getByText('GB')).toBeInTheDocument();
  });
});
