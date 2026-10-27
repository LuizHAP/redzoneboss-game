import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SeasonBracket } from './seasonBracket';

import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';
import type { TeamSummary } from '@game/server/data/league/types';

const team = (id: string, name: string, conference: 'AFC' | 'NFC'): TeamSummary => ({
  ...scheduleTeam(id, name),
  conference,
});

const packers = team('gb', 'Packers', 'NFC');
const niners = team('sf', 'Niners', 'NFC');
const chiefs = team('kc', 'Chiefs', 'AFC');
const bills = team('buf', 'Bills', 'AFC');

const final = (
  id: string,
  home: TeamSummary,
  away: TeamSummary,
  score: [number, number],
  week: number
) => ({
  ...scheduleGame(id, home, away, week),
  status: 'completed' as const,
  homeScore: score[0],
  awayScore: score[1],
});

const bracket = {
  wildCard: [final('wc-nfc', packers, niners, [24, 31], 18)],
  divisional: [final('div-afc', chiefs, bills, [20, 23], 19)],
  conference: [final('conf-afc', bills, chiefs, [17, 10], 20)],
  superBowl: [final('sb', niners, bills, [34, 27], 21)],
  seeds: { gb: 5, sf: 1, kc: 1, buf: 2 },
  byes: [niners, chiefs],
};

describe("the Central's playoff bracket after the season", () => {
  it("shows every round's scores, the Super Bowl included", () => {
    render(<SeasonBracket bracket={bracket} teamId="gb" />);

    const block = screen.getByRole('region', { name: 'Playoff bracket' });
    expect(within(block).getByText('Super Bowl')).toBeInTheDocument();
    for (const score of ['24', '31', '20', '23', '17', '10', '34', '27']) {
      expect(within(block).getAllByText(score).length).toBeGreaterThan(0);
    }
  });

  it("marks the player's team", () => {
    render(<SeasonBracket bracket={bracket} teamId="gb" />);

    // The bracket tints the player's team's rows, as on the Schedule.
    expect(screen.getByTestId('bracket-grid').querySelector('.bg-primary\\/10')).not.toBeNull();
  });
});
