import { describe, expect, it } from 'vitest';

import { buildCoachingNews } from './coachingNews';
import type { CoachingFact } from './types';
import type { NewsTeam } from '../../types';

const teams = new Map<string, NewsTeam>([
  ['team-car', { id: 'team-car', city: 'Carolina', name: 'Panthers', abbreviation: 'CAR' }],
]);
const fact: CoachingFact = {
  teamId: 'team-car',
  kind: 'ai_job_score',
  record: { wins: 3, losses: 14, ties: 0 },
  goal: 'playoffs',
};

function build(overrides: Partial<CoachingFact> = {}, week = 17) {
  return buildCoachingNews({
    seasonId: 'season-1',
    week,
    facts: [{ ...fact, ...overrides }],
    teams,
  })[0]!;
}

describe('buildCoachingNews', () => {
  it('writes an AI firing with importance 2 and the team in the title', () => {
    const item = build();

    expect(item).toMatchObject({
      type: 'coaching',
      importance: 2,
      title: 'Panthers fire their head coach',
      teamIds: ['team-car'],
      playerIds: [],
      gameId: null,
    });
    expect(item.body).toContain('Carolina Panthers');
    expect(item.body).toContain('3-14');
    expect(item.body).toContain('make the playoffs');
  });

  it('says the goal in words for each of the four goals', () => {
    const phrase = (goal: CoachingFact['goal']) => build({ goal }).body;

    expect(phrase('contend')).toContain('contend for the title');
    expect(phrase('playoffs')).toContain('make the playoffs');
    expect(phrase('above_500')).toContain('finish above .500');
    expect(phrase('rebuild')).toContain('rebuild the roster');
  });

  it('puts the record with ties as W-L-T', () => {
    expect(build({ record: { wins: 7, losses: 9, ties: 1 } }).body).toContain('7-9-1');
  });

  it('names the owner when the owner lost patience, and no person', () => {
    const owner = build({ kind: 'ai_owner' }).body;
    const score = build().body;

    expect(owner).toContain('owner');
    expect(score).not.toContain('owner');
    expect(owner).not.toMatch(/Coach [A-Z]/);
  });

  it("gives the player's own dismissal importance 3", () => {
    const blackMonday = build({ kind: 'black_monday' });
    const streak = build({ kind: 'losing_streak' }, 9);

    expect(blackMonday.importance).toBe(3);
    expect(blackMonday.body).toContain('Black Monday');
    expect(streak.importance).toBe(3);
    expect(streak.body).toContain('week 9');
  });

  it('keys each item by season, week, type and team, and is deterministic', () => {
    expect(build().dedupeKey).toBe('season-1:17:coaching:team-car');
    expect(build()).toEqual(build());
  });
});
