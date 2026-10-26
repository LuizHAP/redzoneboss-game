import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BracketGrid } from './bracketGrid';

import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';
import type { TeamSummary } from '@game/server/data/league/types';

const team = (id: string, name: string, conference: 'AFC' | 'NFC'): TeamSummary => ({
  ...scheduleTeam(id, name),
  conference,
});

const packers = team('gb', 'Packers', 'NFC');
const seahawks = team('sea', 'Seahawks', 'NFC');
const niners = team('sf', 'Niners', 'NFC');
const chiefs = team('kc', 'Chiefs', 'AFC');
const bills = team('buf', 'Bills', 'AFC');
const broncos = team('den', 'Broncos', 'AFC');

function final(
  id: string,
  home: TeamSummary,
  away: TeamSummary,
  score: [number, number],
  week = 18
) {
  return {
    ...scheduleGame(id, home, away, week),
    status: 'completed' as const,
    homeScore: score[0],
    awayScore: score[1],
  };
}

const bracket = {
  wildCard: [
    final('wc-nfc', packers, seahawks, [31, 17]),
    final('wc-afc', bills, broncos, [27, 20]),
  ],
  divisional: [scheduleGame('div-nfc', niners, packers, 19)],
  conference: [],
  superBowl: [],
  seeds: { gb: 2, sea: 7, sf: 1, kc: 1, buf: 2, den: 7 },
  byes: [niners, chiefs],
};

describe('BracketGrid', () => {
  it('lays the AFC rounds, the Super Bowl and the NFC rounds out side by side', () => {
    render(<BracketGrid bracket={bracket} userTeamId="gb" />);

    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'AFC Wild Card',
      'AFC Divisional',
      'AFC Championship',
      'Super Bowl',
      'NFC Championship',
      'NFC Divisional',
      'NFC Wild Card',
    ]);
  });

  it('shows seeds, the 1 seeds at rest, finals and the rounds still to come', () => {
    render(<BracketGrid bracket={bracket} userTeamId="gb" />);

    expect(screen.getAllByText('Bye')).toHaveLength(2);
    expect(screen.getAllByText('Final').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('AFC champion')).toBeInTheDocument();
    expect(screen.getByText('NFC champion')).toBeInTheDocument();
    const grid = screen.getByTestId('bracket-grid');
    expect(within(grid).getAllByText('7').length).toBeGreaterThanOrEqual(2);
  });
});
