import type { TeamSimulationStats } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TeamStatsSummary } from './teamStatsSummary';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#111111',
  secondaryColor: '#eeeeee',
});
const stats = (totals: Partial<TeamSimulationStats>) => totals as TeamSimulationStats;

// The team totals showed only in the pause window and the final summary
describe('TeamStatsSummary', () => {
  it('shows the four totals, the away team on the left and the home team on the right', () => {
    render(
      <TeamStatsSummary
        homeTeam={team('CHI')}
        awayTeam={team('ATL')}
        homeStats={stats({ totalYards: 318, passingYards: 224, rushingYards: 94, turnovers: 1 })}
        awayStats={stats({ totalYards: 296, passingYards: 210, rushingYards: 86, turnovers: 0 })}
      />
    );
    const [away, , home] = screen.getByRole('heading', { name: 'TEAM STATS' }).nextElementSibling!
      .children;

    expect(away).toHaveTextContent('ATL');
    expect(home).toHaveTextContent('CHI');
    for (const label of ['TOTAL YARDS', 'PASSING', 'RUSHING', 'TURNOVERS']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByTestId('away-totalYards')).toHaveTextContent('296');
    expect(screen.getByTestId('home-totalYards')).toHaveTextContent('318');
    expect(screen.getByTestId('away-passingYards')).toHaveTextContent('210');
    expect(screen.getByTestId('home-rushingYards')).toHaveTextContent('94');
    expect(screen.getByTestId('home-turnovers')).toHaveTextContent('1');
  });

  it('starts at nothing before the first play', () => {
    render(
      <TeamStatsSummary
        homeTeam={team('CHI')}
        awayTeam={team('ATL')}
        homeStats={null}
        awayStats={null}
      />
    );
    expect(screen.getByTestId('away-totalYards')).toHaveTextContent('0');
    expect(screen.getByTestId('home-turnovers')).toHaveTextContent('0');
  });
});
