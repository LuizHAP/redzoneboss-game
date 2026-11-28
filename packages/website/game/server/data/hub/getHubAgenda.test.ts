import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { answerPressQuestion } from '@endzone/league/services/press/answerPressQuestion';
import { and, eq, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getHub } from './getHub';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

async function weekOneGameId(db: Database, player: TeamPlayer): Promise<string> {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, player.career.seasonId),
        eq(games.week, 1),
        or(eq(games.homeTeamId, player.teamId), eq(games.awayTeamId, player.teamId))
      )
    );
  return game!.id;
}

describe("the agenda in the Central's read", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("opens a new career with the team's week 1 game, then the press conference", async () => {
    const player = await teamPlayerForTest(db);

    const agenda = (await getHub(player))?.agenda;

    const [game, press] = agenda!.items;
    expect(game).toMatchObject({
      kind: 'link',
      to: `/play/game/${await weekOneGameId(db, player)}`,
    });
    expect(press).toMatchObject({ kind: 'press', type: 'press' });
    expect(agenda!.pendingCount).toBe(agenda!.items.length);
  });

  it('lists the first game then the press conference for a new career', async () => {
    const player = await teamPlayerForTest(db);

    const agenda = (await getHub(player))?.agenda;

    expect(agenda?.items.map((item) => item.type)).toEqual(['first_game', 'press']);
    expect(agenda?.items[0]?.title).toBe('Play your first game');
  });

  it('drops the press conference once it is answered', async () => {
    const player = await teamPlayerForTest(db);
    const press = (await getHub(player))?.press;

    await answerPressQuestion(db, player.career.id, press!.id, 'humble');

    const types = (await getHub(player))?.agenda.items.map((item) => item.type);
    expect(types).not.toContain('press');
  });

  it("drops the game once the coach's game is finished", async () => {
    const player = await teamPlayerForTest(db);
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.id, await weekOneGameId(db, player)));

    const types = (await getHub(player))?.agenda.items.map((item) => item.type);
    expect(types).not.toContain('game');
    expect(types).not.toContain('first_game');
  });
});
