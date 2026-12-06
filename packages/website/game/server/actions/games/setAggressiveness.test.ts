import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { finishGame } from './finishGame';
import { kickoff } from './kickoff';
import { playSnap } from './playSnap';
import { readLiveState } from './readLiveState';
import { setAggressiveness } from './setAggressiveness';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const LONG = 120_000;

async function served<Data>(result: Promise<{ ok: true; data: Data } | { ok: false }>) {
  const answer = await result;
  if (!answer.ok) throw new Error(`refused: ${JSON.stringify(answer)}`);
  return answer.data;
}

describe("the coach's choice of aggressiveness", () => {
  let db: Database;
  let gameId: string;
  let otherGameId: string;
  let player: TeamPlayer;
  let side: 'home' | 'away';
  let opponent: 'home' | 'away';

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    ({ gameId, otherGameId } = await teamGameForTest(db, player));
    const [game] = await db.select().from(games).where(eq(games.id, gameId));
    side = game!.homeTeamId === player.teamId ? 'home' : 'away';
    opponent = side === 'home' ? 'away' : 'home';
  });

  it(
    "is visible in the live state, on the player's side only",
    async () => {
      await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));

      const answer = await served(setAggressiveness({ gameId, choice: 'aggressive' }));

      expect(answer.aggressiveness[side]).toEqual({ level: 'aggressive', fixed: true });
      expect(answer.aggressiveness[opponent].fixed).toBe(false);
      const read = await served(readLiveState({ gameId }));
      expect(read.gameState.aggressiveness[side]).toEqual({ level: 'aggressive', fixed: true });
      expect(read.gameState.aggressiveness[opponent].fixed).toBe(false);
    },
    LONG
  );

  it(
    'says whether it starts on the next play, by the snap the client holds',
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      await served(playSnap({ gameId, playType: 'auto', snap: kicked.nextSnap }));

      const behind = await served(
        setAggressiveness({ gameId, choice: 'balanced', snap: kicked.nextSnap })
      );
      const level = await served(
        setAggressiveness({ gameId, choice: 'balanced', snap: kicked.nextSnap + 1 })
      );

      expect(behind.appliesFromNextPlay).toBe(true);
      expect(level.appliesFromNextPlay).toBe(false);
    },
    LONG
  );

  it(
    'is refused for a game that is not the team, one that is over, one before kickoff and an unknown level',
    async () => {
      expect(await setAggressiveness({ gameId: otherGameId, choice: 'aggressive' })).toMatchObject({
        ok: false,
        error: 'not_allowed',
      });
      expect(await setAggressiveness({ gameId, choice: 'aggressive' })).toMatchObject({
        ok: false,
        error: 'not_allowed',
      });
      await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      expect(
        await setAggressiveness({ gameId, choice: 'wild' as unknown as 'auto' })
      ).toMatchObject({ ok: false, error: 'invalid_input' });

      await served(finishGame({ gameId }));

      expect(await setAggressiveness({ gameId, choice: 'aggressive' })).toMatchObject({
        ok: false,
        error: 'game_over',
      });
    },
    LONG
  );
});
