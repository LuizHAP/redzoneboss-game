import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { finishGame } from './finishGame';
import { kickoff } from './kickoff';
import { playSnap } from './playSnap';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

// A rate high enough that the coach's team is hurt in every game
vi.mock('@endzone/engine/injuries/injuryConstants', async (original) => ({
  ...(await original<typeof import('@endzone/engine/injuries/injuryConstants')>()),
  INJURY_RATE_PER_WEIGHT: 0.008,
}));

const LONG = 120_000;

async function served<Data>(result: Promise<{ ok: true; data: Data } | { ok: false }>) {
  const answer = await result;
  if (!answer.ok) throw new Error(`refused: ${JSON.stringify(answer)}`);
  return answer.data;
}

describe('the live game and the injuries it sends', () => {
  let db: Database;
  let gameId: string;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    ({ gameId } = await teamGameForTest(db, player));
  });

  it(
    "sends player_injured once per injury of the coach's team, never for the other team's",
    async () => {
      const kicked = await served(kickoff({ gameId, receivingTeam: 'home', snap: 0 }));
      let snap = kicked.nextSnap;
      const seen = [];
      for (let play = 0; play < 8; play++) {
        const played = await served(playSnap({ gameId, playType: 'auto', snap }));
        snap = played.nextSnap;
        seen.push(...played.play.injuries);
      }
      const finished = await served(finishGame({ gameId }));
      seen.push(...finished.injuries);

      const own = seen.filter((injury) => injury.teamId === player.teamId);
      const sent = serverEventsForTest('player_injured');
      expect(seen.length).toBeGreaterThan(own.length);
      expect(own.length).toBeGreaterThan(2);
      expect(sent).toHaveLength(own.length);
      expect(sent.map((event) => event.properties)).toEqual(
        own.map((injury) => ({
          position: injury.position,
          weeks: injury.weeks ?? 'season',
          starter: injury.starter,
        }))
      );
    },
    LONG
  );
});
