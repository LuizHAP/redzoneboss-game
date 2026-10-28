import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LeagueRankings } from './leagueRankings';

import type { RankedTeam } from '@game/server/data/standings/types';

function ranked(rank: number, name: string, conference: 'AFC' | 'NFC', pointsFor: number) {
  return {
    teamId: `team-${name.toLowerCase()}`,
    teamName: name,
    teamCity: 'City',
    abbreviation: name.slice(0, 3).toUpperCase(),
    conference,
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
    logoUrl: null,
    wins: 10 - rank,
    losses: rank,
    ties: 0,
    pointsFor,
    pointsAgainst: 300,
    conferenceRank: null,
    rank,
    winPercentage: (((10 - rank) / 10) * 100).toFixed(1),
    pointDifferential: pointsFor - 300,
  } satisfies RankedTeam;
}

const rankings = [
  ranked(1, 'Lions', 'NFC', 320),
  ranked(2, 'Bills', 'AFC', 400),
  ranked(3, 'Packers', 'NFC', 350),
];

function names() {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByRole('button').textContent);
}

describe('LeagueRankings', () => {
  it('shows only the conference picked in the filter', () => {
    render(<LeagueRankings rankings={rankings} conferenceFilter="NFC" />);

    expect(names()).toEqual(['City Lions', 'City Packers']);
  });

  it('asks for a conference through the filter', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<LeagueRankings rankings={rankings} onConferenceFilterChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'AFC' }));

    expect(onChange).toHaveBeenCalledWith('AFC');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('sorts by points scored, then flips the order', async () => {
    const user = userEvent.setup();
    render(<LeagueRankings rankings={rankings} />);

    await user.click(screen.getByRole('button', { name: 'PF' }));
    expect(names()).toEqual(['City Bills', 'City Packers', 'City Lions']);

    await user.click(screen.getByRole('button', { name: 'PF' }));
    expect(names()).toEqual(['City Lions', 'City Packers', 'City Bills']);
  });

  it("marks the player's team and opens a team", async () => {
    const onTeamClick = vi.fn();
    const user = userEvent.setup();
    render(<LeagueRankings rankings={rankings} teamId="team-packers" onTeamClick={onTeamClick} />);

    const own = screen.getByText(/City Packers/).closest('tr')!;
    expect(own).toHaveAttribute('aria-current', 'true');
    expect(own).toHaveTextContent('You');

    await user.click(within(own).getByRole('button'));
    expect(onTeamClick).toHaveBeenCalledWith('team-packers');
  });
});
