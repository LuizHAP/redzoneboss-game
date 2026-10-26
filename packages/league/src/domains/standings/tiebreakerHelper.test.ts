import type { Game } from '@endzone/database/schema/games';
import type { TeamStats } from '@endzone/database/schema/seasons';
import type { Team } from '@endzone/database/schema/teams';
import { describe, it, expect, vi } from 'vitest';

import {
  buildStanding,
  sortByWinPercentage,
  groupByWinPercentage,
  resolveHeadToHeadTiebreaker,
} from './tiebreakerHelper';
import type { DivisionStanding } from './types';

/**
 * Characterization tests for the standings tiebreaker helpers.
 *
 * Added alongside narrowing `findHeadToHeadGames` from `Promise<any[]>` to
 * `Promise<Game[]>`. That change is types-only, so every assertion here must hold
 * identically before and after it — these tests pin the runtime behavior so the
 * narrowing is provably inert.
 */

function team(id: string, abbreviation: string): Team {
  return {
    id,
    name: `Team ${id}`,
    city: `City ${id}`,
    abbreviation,
    conference: 'AFC',
    division: 'North',
    logoUrl: null,
    primaryColor: '#000000',
    secondaryColor: '#ffffff',
    stadiumId: `stadium-${id}`,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
}

function stats(overrides: Partial<TeamStats>): TeamStats {
  return {
    id: 'stats-1',
    teamId: 'team-1',
    seasonId: 'season-1',
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  } as TeamStats;
}

function standing(overrides: Partial<DivisionStanding> & { id: string }): DivisionStanding {
  const { id, ...rest } = overrides;
  return {
    team: team(id, id.toUpperCase()),
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    winPercentage: 0,
    divisionRank: 0,
    ...rest,
  };
}

function game(overrides: Partial<Game>): Game {
  return {
    id: 'game-1',
    seasonId: 'season-1',
    week: 1,
    homeTeamId: 'team-1',
    awayTeamId: 'team-2',
    stadiumId: 'stadium-1',
    scheduledDate: '2026-09-01',
    status: 'completed',
    homeScore: 0,
    awayScore: 0,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  } as Game;
}

describe('buildStanding', () => {
  it('derives record and win percentage from the stats map', () => {
    const t = team('team-1', 'T1');
    const map = new Map<string, TeamStats>([
      ['team-1', stats({ wins: 10, losses: 5, ties: 1, pointsFor: 400, pointsAgainst: 300 })],
    ]);

    const result = buildStanding(t, map);

    expect(result.wins).toBe(10);
    expect(result.losses).toBe(5);
    expect(result.ties).toBe(1);
    expect(result.pointsFor).toBe(400);
    expect(result.pointsAgainst).toBe(300);
    // A tie counts as half a win, as in the NFL: 4-1-1 ranked behind 4-2
    expect(result.winPercentage).toBeCloseTo(10.5 / 16);
    expect(result.divisionRank).toBe(0);
  });

  it('falls back to a zeroed record when the team has no stats row', () => {
    const result = buildStanding(team('team-9', 'T9'), new Map());

    expect(result.wins).toBe(0);
    expect(result.losses).toBe(0);
    expect(result.pointsFor).toBe(0);
    // No games played must not produce NaN from a 0/0 division.
    expect(result.winPercentage).toBe(0);
  });
});

describe('sortByWinPercentage', () => {
  it('orders by win percentage descending', () => {
    const sorted = sortByWinPercentage([
      standing({ id: 'low', winPercentage: 0.25 }),
      standing({ id: 'high', winPercentage: 0.75 }),
      standing({ id: 'mid', winPercentage: 0.5 }),
    ]);

    expect(sorted.map((s) => s.team.id)).toEqual(['high', 'mid', 'low']);
  });

  it('breaks equal win percentage with points scored', () => {
    const sorted = sortByWinPercentage([
      standing({ id: 'fewer', winPercentage: 0.5, pointsFor: 200 }),
      standing({ id: 'more', winPercentage: 0.5, pointsFor: 350 }),
    ]);

    expect(sorted.map((s) => s.team.id)).toEqual(['more', 'fewer']);
  });

  it('breaks a full tie with the season coin toss, never the order of the rows', () => {
    const tied = () => [
      standing({ id: 'a', winPercentage: 0.5, pointsFor: 300 }),
      standing({ id: 'b', winPercentage: 0.5, pointsFor: 300 }),
      standing({ id: 'c', winPercentage: 0.5, pointsFor: 300 }),
    ];
    const order = (rows: DivisionStanding[], seasonId: string) =>
      sortByWinPercentage(rows, seasonId).map((s) => s.team.id);

    for (const seasonId of ['season-1', 'season-2', 'season-3']) {
      expect(order(tied().reverse(), seasonId)).toEqual(order(tied(), seasonId));
    }
    const orders = new Set(
      Array.from({ length: 20 }, (_, i) => order(tied(), `season-${i}`).join(','))
    );
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('groupByWinPercentage', () => {
  it('buckets standings that share a win percentage to the third decimal', () => {
    const grouped = groupByWinPercentage([
      standing({ id: 'a', winPercentage: 0.5 }),
      standing({ id: 'b', winPercentage: 0.5 }),
      standing({ id: 'c', winPercentage: 0.25 }),
    ]);

    expect(grouped.get(500)?.map((s) => s.team.id)).toEqual(['a', 'b']);
    expect(grouped.get(250)?.map((s) => s.team.id)).toEqual(['c']);
    expect(grouped.size).toBe(2);
  });
});

describe('resolveHeadToHeadTiebreaker', () => {
  const team1 = standing({ id: 'team-1', winPercentage: 0.5, pointsFor: 200 });
  const team2 = standing({ id: 'team-2', winPercentage: 0.5, pointsFor: 300 });

  it('falls back to win percentage ordering when they never met', async () => {
    const find = vi.fn().mockResolvedValue([]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    expect(find).toHaveBeenCalledWith('team-1', 'team-2', 'season-1');
    // Equal percentage, so points scored decides: team-2 has more.
    expect(result.map((s) => s.team.id)).toEqual(['team-2', 'team-1']);
  });

  it('puts the head-to-head winner first when it won at home', async () => {
    const find = vi
      .fn()
      .mockResolvedValue([
        game({ homeTeamId: 'team-1', awayTeamId: 'team-2', homeScore: 24, awayScore: 17 }),
      ]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    expect(result.map((s) => s.team.id)).toEqual(['team-1', 'team-2']);
  });

  it('puts the head-to-head winner first when it won away', async () => {
    const find = vi
      .fn()
      .mockResolvedValue([
        game({ homeTeamId: 'team-1', awayTeamId: 'team-2', homeScore: 10, awayScore: 30 }),
      ]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    expect(result.map((s) => s.team.id)).toEqual(['team-2', 'team-1']);
  });

  it('ignores games that are not completed', async () => {
    const find = vi
      .fn()
      .mockResolvedValue([
        game({ status: 'scheduled', homeTeamId: 'team-1', homeScore: 50, awayScore: 0 }),
      ]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    // The scheduled blowout must not count, so points scored decides again.
    expect(result.map((s) => s.team.id)).toEqual(['team-2', 'team-1']);
  });

  it('falls back to win percentage when the head-to-head split is even', async () => {
    const find = vi.fn().mockResolvedValue([
      game({
        id: 'g1',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        homeScore: 21,
        awayScore: 14,
      }),
      game({
        id: 'g2',
        homeTeamId: 'team-2',
        awayTeamId: 'team-1',
        homeScore: 28,
        awayScore: 20,
      }),
    ]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    expect(result.map((s) => s.team.id)).toEqual(['team-2', 'team-1']);
  });

  it('treats a tied completed game as no head-to-head advantage', async () => {
    const find = vi
      .fn()
      .mockResolvedValue([
        game({ homeTeamId: 'team-1', awayTeamId: 'team-2', homeScore: 17, awayScore: 17 }),
      ]);

    const result = await resolveHeadToHeadTiebreaker(team1, team2, 'season-1', find);

    expect(result.map((s) => s.team.id)).toEqual(['team-2', 'team-1']);
  });
});
