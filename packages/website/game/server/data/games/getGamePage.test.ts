import { games, plays } from '@endzone/database/schema/games';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getGamePage } from './getGamePage';

import { finishGame } from '@game/server/actions/games/finishGame';
import { kickoff } from '@game/server/actions/games/kickoff';
import { finishGuidedGame } from '@game/server/actions/me/finishGuidedGame';
import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { signInForTest } from '@game/server/testing/testSession';

const LONG = 120_000;

describe("a live game's page", () => {
  let db: Database;
  let player: TeamPlayer;
  let gameId: string;
  let otherGameId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    ({ gameId, otherGameId } = await teamGameForTest(db, player));
  });

  it("opens the team's game with both teams, their records, and the week's other games", async () => {
    const [game] = await db.select().from(games).where(eq(games.id, gameId));

    const page = await getGamePage(player, gameId);

    expect(page?.homeTeam).toMatchObject({
      id: game!.homeTeamId,
      standings: { wins: 0, losses: 0, ties: 0 },
    });
    expect(page?.awayTeam.id).toBe(game!.awayTeamId);
    expect(page?.stadium.id).toBe(game!.stadiumId);
    expect(page?.userTeamId).toBe(player.teamId);
    expect(page?.initialization.currentWeek).toBe(1);
    expect(page?.initialization.weekGames).toHaveLength(15);
    expect(page?.initialization.weekGames.map((other) => other.id)).not.toContain(gameId);
    expect(page?.initialization).toMatchObject({ liveGame: null, finishedGame: null });
  });

  it("does not open another team's game", async () => {
    expect(await getGamePage(player, otherGameId)).toBeNull();
  });

  it("does not open the same team's game in another player's career", async () => {
    const other = await careerForTest(db, player.teamId);
    const { gameId: theirGameId } = await teamGameForTest(db, {
      teamId: player.teamId,
      career: other,
    });

    expect(await getGamePage(player, theirGameId)).toBeNull();
  });

  it(
    'continues a game in progress where its saved situation left it, keeping its plays',
    async () => {
      await kickoff({ gameId, receivingTeam: 'home', snap: 0 });
      const saved = await db.select().from(plays).where(eq(plays.gameId, gameId));

      const page = await getGamePage(player, gameId);

      expect(page?.initialization.liveGame?.nextSnap).toBe(1);
      expect(page?.initialization.liveGame?.plays).toHaveLength(saved.length);
      expect(await db.select().from(plays).where(eq(plays.gameId, gameId))).toHaveLength(
        saved.length
      );
    },
    LONG
  );

  it(
    'opens a finished game with its score and box score',
    async () => {
      await kickoff({ gameId, receivingTeam: 'home', snap: 0 });
      await finishGame({ gameId });
      const [game] = await db.select().from(games).where(eq(games.id, gameId));

      const page = await getGamePage(player, gameId);

      expect(page?.initialization.finishedGame).toMatchObject({
        homeScore: game!.homeScore,
        awayScore: game!.awayScore,
        boxScore: { home: expect.any(Object), away: expect.any(Object) },
      });
      expect(page?.initialization.liveGame).toBeNull();
    },
    LONG
  );

  it("carries the account's guided game state, as stored for that account", async () => {
    expect((await getGamePage(player, gameId))?.guidedGame).toBe('due');

    await db.update(users).set({ guidedGame: 'done' }).where(eq(users.id, player.userId));
    expect((await getGamePage(player, gameId))?.guidedGame).toBe('done');

    await db.update(users).set({ guidedGame: 'replay' }).where(eq(users.id, player.userId));
    expect((await getGamePage(player, gameId))?.guidedGame).toBe('replay');
  });

  it('reads the trail done on the next page load once the account finished it', async () => {
    signInForTest(player.userId);

    expect(await finishGuidedGame()).toEqual({ ok: true, data: null });

    expect((await getGamePage(player, gameId))?.guidedGame).toBe('done');
  });
});
