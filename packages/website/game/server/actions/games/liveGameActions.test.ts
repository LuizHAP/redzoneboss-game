import { games, plays } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finishGame } from './finishGame';
import { kickoff } from './kickoff';
import { playSnap } from './playSnap';
import { readLiveState } from './readLiveState';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

const LONG = 120_000;

async function served<Data>(result: Promise<{ ok: true; data: Data } | { ok: false }>) {
  const answer = await result;
  if (!answer.ok) throw new Error(`refused: ${JSON.stringify(answer)}`);
  return answer.data;
}

describe("the live game's actions", () => {
  let db: Database;
  let gameId: string;
  let otherGameId: string;
  let laterGameId: string;
  let player: TeamPlayer;

  const playsOf = async () =>
    db.select({ id: plays.id }).from(plays).where(eq(plays.gameId, gameId));

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    ({ gameId, otherGameId, laterGameId } = await teamGameForTest(db, player));
  });

  // Each call builds its own server instance over the saved situation (SC-003).
  it(
    'play one game as one play-by-play, whichever instance answers each snap',
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      let snap = kicked.nextSnap;
      let last = await served(playSnap({ gameId, playType: 'auto', snap }));
      for (let play = 0; play < 5; play++) {
        snap = last.nextSnap;
        last = await served(playSnap({ gameId, playType: 'auto', snap }));
      }
      const saved = await playsOf();

      const retried = await served(playSnap({ gameId, playType: 'auto', snap }));

      expect(retried.play).toEqual(last.play);
      expect(await playsOf()).toHaveLength(saved.length);
      expect(new Set(saved.map((play) => play.id)).size).toBe(saved.length);
      expect(await playSnap({ gameId, playType: 'auto', snap: 1 })).toEqual({
        ok: false,
        error: 'stale_snap',
        message: expect.any(String),
        currentSnap: last.nextSnap,
      });
      expect((await served(readLiveState({ gameId }))).nextSnap).toBe(last.nextSnap);
    },
    LONG
  );

  it(
    'finish the game on the server and answer its box score, then refuse more snaps',
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'away', snap: 0 }));

      const finished = await served(finishGame({ gameId }));

      expect(finished.gameState.isCompleted).toBe(true);
      expect(finished.boxScore?.home.totalYards).toEqual(expect.any(Number));
      expect(await playSnap({ gameId, playType: 'auto', snap: finished.nextSnap })).toMatchObject({
        ok: false,
        error: 'game_over',
      });
      expect(kicked.nextSnap).toBe(1);
    },
    LONG
  );

  it("refuse another team's game, playing nothing", async () => {
    for (const refused of [
      await kickoff({ gameId: otherGameId, receivingTeam: 'home', snap: 0 }),
      await playSnap({ gameId: otherGameId, playType: 'auto' }),
      await finishGame({ gameId: otherGameId }),
      await readLiveState({ gameId: otherGameId }),
    ]) {
      expect(refused).toMatchObject({ ok: false, error: 'not_allowed' });
    }
    expect(await db.select().from(plays).where(eq(plays.gameId, otherGameId))).toEqual([]);
    expect(serverEventsForTest('game_started', 'game_finished')).toEqual([]);
  });

  it("refuse the same team's game in another player's career, playing nothing", async () => {
    const other = await careerForTest(db, player.teamId);
    const { gameId: theirGameId } = await teamGameForTest(db, {
      teamId: player.teamId,
      career: other,
    });

    for (const refused of [
      await kickoff({ gameId: theirGameId, receivingTeam: 'home', snap: 0 }),
      await playSnap({ gameId: theirGameId, playType: 'auto' }),
      await finishGame({ gameId: theirGameId }),
      await readLiveState({ gameId: theirGameId }),
    ]) {
      expect(refused).toMatchObject({ ok: false, error: 'not_allowed' });
    }
    expect(await db.select().from(plays).where(eq(plays.gameId, theirGameId))).toEqual([]);
    const [theirs] = await db.select().from(games).where(eq(games.id, theirGameId));
    expect(theirs?.status).toBe('scheduled');
  });

  it("refuse to play the team's game of a later week, playing nothing", async () => {
    for (const refused of [
      await kickoff({ gameId: laterGameId, receivingTeam: 'home', snap: 0 }),
      await playSnap({ gameId: laterGameId, playType: 'auto' }),
      await finishGame({ gameId: laterGameId }),
    ]) {
      expect(refused).toMatchObject({ ok: false, error: 'not_allowed' });
    }
    expect(await db.select().from(plays).where(eq(plays.gameId, laterGameId))).toEqual([]);
    const [later] = await db
      .select({ status: games.status })
      .from(games)
      .where(eq(games.id, laterGameId));
    expect(later?.status).toBe('scheduled');
  });

  it(
    'count the kickoff and the end of the game once each, however often a snap is asked again',
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      const finished = await served(finishGame({ gameId }));
      await playSnap({ gameId, playType: 'auto', snap: finished.nextSnap - 1 });
      await finishGame({ gameId });

      const [game] = await db.select().from(games).where(eq(games.id, gameId));
      const home = game!.homeTeamId === player.teamId;
      const pointsFor = home ? finished.gameState.homeScore : finished.gameState.awayScore;
      const pointsAgainst = home ? finished.gameState.awayScore : finished.gameState.homeScore;
      expect(kicked.nextSnap).toBe(1);
      expect(serverEventsForTest('game_started')).toEqual([
        {
          person: player,
          event: 'game_started',
          properties: { game_id: gameId, week: game!.week },
        },
      ]);
      expect(serverEventsForTest('game_finished')).toEqual([
        {
          person: player,
          event: 'game_finished',
          properties: {
            game_id: gameId,
            week: game!.week,
            result: pointsFor > pointsAgainst ? 'win' : pointsFor < pointsAgainst ? 'loss' : 'tie',
            points_for: pointsFor,
            points_against: pointsAgainst,
            finished_by: 'simulated_rest',
            playoff_round: null,
          },
        },
      ]);
    },
    LONG
  );

  it(
    'count a game the last snap ended as finished by a snap',
    async () => {
      let next = (await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }))).nextSnap;
      for (let play = 0; play < 400; play++) {
        const played = await served(playSnap({ gameId, playType: 'auto', snap: next }));
        next = played.nextSnap;
        if (played.gameState.isCompleted) break;
      }

      expect(serverEventsForTest('game_finished')).toEqual([
        expect.objectContaining({
          properties: expect.objectContaining({ game_id: gameId, finished_by: 'snap' }),
        }),
      ]);
    },
    LONG
  );

  it(
    'refuse a second opening kickoff',
    async () => {
      await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));

      expect(await kickoff({ gameId, receivingTeam: 'home', snap: 1 })).toMatchObject({
        ok: false,
        error: 'not_allowed',
      });
    },
    LONG
  );
});
