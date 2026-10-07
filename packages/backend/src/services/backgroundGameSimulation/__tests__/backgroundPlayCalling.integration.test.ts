import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { backgroundGameSimulation } from '../backgroundGameSimulation';

import { games, plays, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const PASSES = ['pass', 'screen', 'play_action'];
const RUNS = ['run', 'draw', 'qb_sneak'];

interface PlayRow {
  play_type: string;
  player_id: string | null;
  team_id: string;
  description: string;
  distance: number;
}

describe('play calling in background games', () => {
  const playTypes: string[] = [];
  const sneaks: PlayRow[] = [];
  const scrambles: PlayRow[] = [];
  const passers = new Set<string>();
  let gamesPlayed = 0;

  beforeAll(async () => {
    const db = await initTestDatabase();
    const seasonId = (
      await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
    )[0]!.id;
    const weekGames = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await backgroundGameSimulation.startWeekSimulation(1, seasonId, weekGames[0]!.id, 'slow');
    try {
      await backgroundGameSimulation.accelerateWeekSimulation(1, seasonId);
    } finally {
      await backgroundGameSimulation.stopAll();
      vi.useRealTimers();
    }

    for (const game of weekGames.slice(1)) {
      const rows: PlayRow[] = await db
        .select({
          play_type: plays.playType,
          player_id: plays.playerId,
          team_id: plays.teamId,
          description: plays.description,
          distance: plays.distance,
        })
        .from(plays)
        .where(eq(plays.gameId, game.id));
      playTypes.push(...rows.map((row) => row.play_type));
      for (const row of rows) {
        if (row.description.includes(' scrambles for ')) scrambles.push(row);
        if (row.play_type === 'qb_sneak') sneaks.push(row);
        if (row.play_type === 'pass' && row.player_id !== null)
          passers.add(`${row.team_id}:${row.player_id}`);
      }
      gamesPlayed++;
    }
  });

  // They sneaked the QB on 5% of plays whatever the distance, 1st & 10 included. How many
  // sneaks a 15-game week has is left to the instant league samples: this one is a different
  // random week every run.
  it('keeps QB sneaks for short yardage', () => {
    expect(sneaks.filter((sneak) => sneak.distance > 3)).toEqual([]);
  });

  // NFL offenses pass on more than half their snaps; these games ran on about 58%.
  it('passes on at least half of the scrimmage plays', () => {
    const passes = playTypes.filter((type) => PASSES.includes(type)).length;
    const runs = playTypes.filter((type) => RUNS.includes(type)).length;
    expect(passes / (passes + runs)).toBeGreaterThanOrEqual(0.5);
  });

  // NFL passers run with about one dropback in eighteen, and the run counts as a rush in the
  // box score, not as a pass.
  it('stores a scramble as a run by the passer', () => {
    expect(scrambles.length).toBeGreaterThan(0);
    for (const scramble of scrambles) {
      expect(scramble.play_type).toBe('run');
      expect(passers.has(`${scramble.team_id}:${scramble.player_id}`)).toBe(true);
    }
  });
});
