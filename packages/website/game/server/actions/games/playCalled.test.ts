import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finishGame } from './finishGame';
import { kickoff } from './kickoff';
import { playSnap } from './playSnap';
import { setAggressiveness } from './setAggressiveness';

import type { TeamPlayer } from '@game/server/session/types';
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

describe("the plays of the player's live game, counted for the retention funnel", () => {
  let db: Database;
  let gameId: string;
  let week: number;
  let side: 'home' | 'away';
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    ({ gameId } = await teamGameForTest(db, player));
    const [game] = await db.select().from(games).where(eq(games.id, gameId));
    week = game!.week;
    side = game!.homeTeamId === player.teamId ? 'home' : 'away';
  });

  it(
    'counts each play once, the first one marked, and nothing for the kickoff, a retry or the rest simulated',
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      expect(serverEventsForTest('play_called')).toEqual([]);

      const first = await served(playSnap({ gameId, playType: 'auto', snap: kicked.nextSnap }));
      const second = await served(playSnap({ gameId, playType: 'auto', snap: first.nextSnap }));
      const third = await served(playSnap({ gameId, playType: 'auto', snap: second.nextSnap }));
      await served(playSnap({ gameId, playType: 'auto', snap: second.nextSnap }));
      await playSnap({ gameId, playType: 'auto', snap: 1 });
      await served(finishGame({ gameId }));

      expect(serverEventsForTest('play_called')).toEqual(
        [first, second, third].map((played, index) => ({
          person: player,
          event: 'play_called',
          properties: {
            game_id: gameId,
            week,
            play_type: played.play.playType,
            first_of_game: index === 0,
            aggressiveness: played.play.aggressiveness,
          },
        }))
      );
      expect(first).not.toHaveProperty('firstOfGame');
    },
    LONG
  );

  it(
    'marks exactly one first play in a whole game played snap by snap',
    async () => {
      let next = (await served(kickoff({ gameId, receivingTeam: 'away', snap: 0 }))).nextSnap;
      let snaps = 0;
      for (let play = 0; play < 400; play++) {
        const played = await served(playSnap({ gameId, playType: 'auto', snap: next }));
        snaps++;
        next = played.nextSnap;
        if (played.gameState.isCompleted) break;
      }

      const sent = serverEventsForTest('play_called').map(
        (one) => one.properties as { first_of_game: boolean }
      );
      expect(sent).toHaveLength(snaps);
      expect(sent.filter((properties) => properties.first_of_game)).toHaveLength(1);
      expect(sent[0]?.first_of_game).toBe(true);
    },
    LONG
  );

  it(
    "carries the offense's level on every play, the coach's fixed level on his own snaps",
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: side, snap: 0 }));
      await served(setAggressiveness({ gameId, choice: 'aggressive' }));
      let next = kicked.nextSnap;
      const played = [];
      for (let play = 0; play < 8; play++) {
        const one = await served(playSnap({ gameId, playType: 'auto', snap: next }));
        played.push(one);
        next = one.nextSnap;
        if (one.gameState.isCompleted) break;
      }

      const sent = serverEventsForTest('play_called').map(
        (one) => (one.properties as { aggressiveness: string }).aggressiveness
      );
      expect(sent).toEqual(played.map((one) => one.play.aggressiveness));
      expect(
        sent.every((level) => ['conservative', 'balanced', 'aggressive'].includes(level))
      ).toBe(true);
      const own = played.filter((one) => one.play.offense === side);
      expect(own.length).toBeGreaterThan(0);
      expect(own.every((one) => one.play.aggressiveness === 'aggressive')).toBe(true);
    },
    LONG
  );
});
