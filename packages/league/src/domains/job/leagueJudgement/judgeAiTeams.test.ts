import { describe, expect, it, vi } from 'vitest';

import { judgeAiTeams } from './judgeAiTeams';
import { replayTeamSeason } from './replayTeamSeason';
import type { RegularResult } from './types';
import { DISMISSAL } from '../jobThresholds/jobThresholds';

vi.mock('./replayTeamSeason', { spy: true });

const teams = Array.from({ length: 32 }, (_, i) => `team-${String(i + 1).padStart(2, '0')}`);
const ranks = new Map(teams.map((id, index) => [id, index + 1]));

// Teams meet in pairs (1 and 2, 3 and 4, ...) for 16 weeks; `winner` names the pair's winner or
// null for a tie, with the home side alternating.
function league(winner: (pair: [string, string]) => string | null): RegularResult[] {
  const results: RegularResult[] = [];
  for (let week = 1; week <= 16; week += 1) {
    for (let i = 0; i < teams.length; i += 2) {
      const [a, b] = [teams[i]!, teams[i + 1]!];
      const [home, away] = week % 2 === 0 ? [b, a] : [a, b];
      const won = winner([a, b]);
      results.push({
        week,
        homeTeamId: home,
        awayTeamId: away,
        homeScore: won === null ? 17 : won === home ? 27 : 10,
        awayScore: won === null ? 17 : won === away ? 27 : 10,
      });
    }
  }
  return results;
}

const judge = (results: RegularResult[], careerTeamId = 'none') =>
  judgeAiTeams({ results, ranks, careerTeamId });
const firedIds = (results: RegularResult[], careerTeamId?: string) =>
  judge(results, careerTeamId).map((firing) => firing.teamId);

describe('judgeAiTeams', () => {
  it.each(teams)('fires %s when it loses every game and keeps it when it wins every game', (id) => {
    const partner =
      teams[teams.indexOf(id) % 2 === 0 ? teams.indexOf(id) + 1 : teams.indexOf(id) - 1]!;

    expect(firedIds(league(() => partner))).toContain(id);
    expect(firedIds(league(() => id))).not.toContain(id);
  });

  it('keeps a team above both lines', () => {
    expect(judge(league(() => null))).toEqual([]);
  });

  it('never judges the career team, even when it loses every game', () => {
    const results = league(([a]) => (a === 'team-01' ? 'team-02' : null));

    expect(firedIds(results)).toContain('team-01');
    expect(firedIds(results, 'team-01')).not.toContain('team-01');
  });

  it('fires a contender for the owner when its score is above the line', () => {
    vi.mocked(replayTeamSeason).mockReturnValueOnce({
      teamId: 'team-01',
      trust: { owner: DISMISSAL.BLACK_MONDAY_OWNER_UNDER - 1, fans: 90, lockerRoom: 90 },
      score: DISMISSAL.BLACK_MONDAY_SCORE_UNDER + 10,
      record: { wins: 8, losses: 9, ties: 0 },
      goal: 'contend',
    });

    const [firing] = judge(league(() => null));

    expect(firing).toMatchObject({ teamId: 'team-01', reason: 'owner' });
  });

  it('orders the firings by team id', () => {
    const ids = firedIds(league(([a]) => (a < 'team-10' ? teams[teams.indexOf(a) + 1]! : null)));

    expect(ids.length).toBeGreaterThan(1);
    expect(ids).toEqual([...ids].sort());
  });
});
