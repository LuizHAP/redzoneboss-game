import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getRoster } from './getRoster';

import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's roster", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the player's own team, grouped by status, with its counts", async () => {
    const player = await teamPlayerForTest(db);
    const onTeam = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, player.teamId));

    const { roster, rosterCounts } = await getRoster(player);

    expect(roster.all.map((p) => p.id).sort()).toEqual(onTeam.map((p) => p.id).sort());
    expect(rosterCounts?.total).toBe(onTeam.length);
  });

  it("shows the career's own statuses and team, not another career's", async () => {
    const player = await teamPlayerForTest(db);
    const other = await careerForTest(db, player.teamId);
    const [moved, benched] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, player.teamId), eq(players.status, 'active')))
      .limit(2);
    const ofCareer = (careerId: string, playerId: string) =>
      and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId));
    await db
      .update(careerPlayers)
      .set({ teamId: null })
      .where(ofCareer(player.career.id, moved!.id));
    await db
      .update(careerPlayers)
      .set({ status: 'inactive' })
      .where(ofCareer(player.career.id, benched!.id));
    await db
      .update(careerPlayers)
      .set({ status: 'injured_reserve' })
      .where(ofCareer(other.id, benched!.id));

    const { roster } = await getRoster(player);

    expect(roster.all.map((p) => p.id)).not.toContain(moved!.id);
    expect(roster.inactive.map((p) => p.id)).toContain(benched!.id);
    expect(roster.injuredReserve.map((p) => p.id)).not.toContain(benched!.id);
  });

  it("reads the coach's team's open injuries by player, not another team's, not a healed one", async () => {
    const player = await teamPlayerForTest(db);
    const [own, healed] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, player.teamId), eq(players.position, 'WR')))
      .limit(2);
    const [foreign] = await db
      .select({ id: players.id, teamId: players.teamId })
      .from(players)
      .where(ne(players.teamId, player.teamId))
      .limit(1);
    const [game] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)))
      .limit(1);
    const hurt = (id: string, playerId: string, teamId: string, status: string) =>
      db.execute(
        sql`insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name, weeks_out, weeks_left, counted_week, starter, status)
            values (${id}, ${player.career.id}, ${player.career.seasonId}, ${game!.id}, ${playerId}, ${teamId}, 1, 'knee', 5, 5, 1, true, ${status})`
      );
    await hurt('i1', own!.id, player.teamId, 'open');
    await hurt('i2', healed!.id, player.teamId, 'healed');
    await hurt('i3', foreign!.id, foreign!.teamId!, 'open');

    const { injuries, currentWeek } = await getRoster(player);

    expect(Object.keys(injuries)).toEqual([own!.id]);
    expect(injuries[own!.id]).toMatchObject({ weeksLeft: 5, returnWeek: 7, seasonEnding: false });
    expect(currentWeek).toBeGreaterThanOrEqual(1);
  });

  it('shows the injury of a player traded in, hurt while he was on another team', async () => {
    const player = await teamPlayerForTest(db);
    const [foreign] = await db
      .select({ id: players.id, teamId: players.teamId })
      .from(players)
      .where(and(ne(players.teamId, player.teamId), eq(players.status, 'active')))
      .limit(1);
    const [game] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)))
      .limit(1);
    await db.execute(
      sql`insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name, weeks_out, weeks_left, counted_week, starter)
          values ('i9', ${player.career.id}, ${player.career.seasonId}, ${game!.id}, ${foreign!.id}, ${foreign!.teamId}, 1, 'knee', 5, 5, 1, true)`
    );
    await db
      .update(careerPlayers)
      .set({ teamId: player.teamId })
      .where(
        and(eq(careerPlayers.careerId, player.career.id), eq(careerPlayers.playerId, foreign!.id))
      );

    const { injuries } = await getRoster(player);

    expect(Object.keys(injuries)).toEqual([foreign!.id]);
  });
});
