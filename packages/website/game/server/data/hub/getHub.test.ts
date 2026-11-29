import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { employedOfferForTest } from '@endzone/league/testing/employedOfferForTest';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getHub } from './getHub';

import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const BASE_SEASON = 'season-2026';

describe("the player's Central", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the hub of the player's team, with the current week of the league", async () => {
    const player = await teamPlayerForTest(db);

    const hub = await getHub(player);

    expect(hub?.team.id).toBe(player.teamId);
    expect(hub?.season?.currentWeek).toBe(1);
    expect(hub?.weekGames).toHaveLength(16);
    expect(hub?.roster.count).toBeGreaterThan(0);
  });

  it('reads the employed offer only while the season is in the playoffs', async () => {
    const player = await teamPlayerForTest(db);
    await employedOfferForTest(db, player.career.id, player.career.seasonId);

    expect((await getHub(player))?.employedOffer).toBeNull();

    await db
      .update(seasons)
      .set({ status: 'playoffs' })
      .where(eq(seasons.id, player.career.seasonId));

    expect((await getHub(player))?.employedOffer).toMatchObject({
      status: 'waiting',
      team: { id: 'team-kc' },
    });
  });

  it("does not move with another player's career or the league's base season", async () => {
    const player = await teamPlayerForTest(db);
    const other = await careerForTest(db, player.teamId);
    const before = await getHub(player);
    for (const seasonId of [other.seasonId, BASE_SEASON]) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 30, awayScore: 3 })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
      await db
        .update(teamStats)
        .set({ wins: 1, pointsFor: 30 })
        .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, player.teamId)));
    }
    await db
      .update(careerPlayers)
      .set({ teamId: null })
      .where(eq(careerPlayers.careerId, other.id));

    const hub = await getHub(player);

    expect(hub).toEqual(before);
    expect(hub?.weekGames.every((game) => game.status === 'scheduled')).toBe(true);
  });

  it('recaps the week just closed with the saved score of every game, and only when asked', async () => {
    const player = await teamPlayerForTest(db);
    const weekOne = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));
    for (const [index, { id }] of weekOne.entries()) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: index + 10, awayScore: index })
        .where(eq(games.id, id));
    }
    const saved = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));

    const recap = (await getHub(player, 1))?.recap;

    const shown = [recap!.teamGame!, ...recap!.games].map((game) => ({
      id: game.id,
      homeTeamId: game.home.team.id,
      awayTeamId: game.away.team.id,
      homeScore: game.home.score,
      awayScore: game.away.score,
    }));
    const stored = saved.map(({ id, homeTeamId, awayTeamId, homeScore, awayScore }) => ({
      id,
      homeTeamId,
      awayTeamId,
      homeScore,
      awayScore,
    }));
    expect(shown).toHaveLength(16);
    expect(shown).toEqual(expect.arrayContaining(stored));
    expect(
      recap?.teamGame?.home.team.id === player.teamId ||
        recap?.teamGame?.away.team.id === player.teamId
    ).toBe(true);
    expect((await getHub(player))?.recap).toBeNull();
    expect((await getHub(player, 2))?.recap).toBeNull();
  });
});
