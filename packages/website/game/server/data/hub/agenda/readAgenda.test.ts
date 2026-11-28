import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { endCareer } from '@endzone/league/services/career/endCareer';
import { hasFinishedCareerGame } from '@endzone/league/services/career/hasFinishedCareerGame';
import { startCareer } from '@endzone/league/services/career/startCareer';
import { loadHubSnapshot } from '@endzone/league/services/hub/hubSnapshotService';
import { and, eq, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readAgenda } from './readAgenda';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeDraftBlock } from '@game/__tests__/mocks/pendingDecisions';
import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

vi.mock('@endzone/league/services/career/hasFinishedCareerGame', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@endzone/league/services/career/hasFinishedCareerGame')>();
  return { hasFinishedCareerGame: vi.fn(actual.hasFinishedCareerGame) };
});

const NO_CAREER_USER = '7a1c2b3a-0000-4000-8000-000000000140';

let db: Database;

beforeEach(async () => {
  vi.mocked(hasFinishedCareerGame).mockClear();
  db = await openServerTestDatabase();
});

async function weekOneGameId(player: TeamPlayer, seasonId = player.career.seasonId) {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, 1),
        or(eq(games.homeTeamId, player.teamId), eq(games.awayTeamId, player.teamId))
      )
    );
  return game!.id;
}

async function agendaOf(player: TeamPlayer, seasonId = player.career.seasonId) {
  const snapshot = await loadHubSnapshot(db, player.teamId, seasonId);
  return readAgenda(db, player.userId, snapshot!);
}

describe('readAgenda, the first game', () => {
  it('lists the first game for a new career', async () => {
    const player = await teamPlayerForTest(db);

    const [first] = (await agendaOf(player)).items;

    expect(first).toMatchObject({ type: 'first_game', cta: 'Play' });
  });

  it('resumes the first game while it is in progress', async () => {
    const player = await teamPlayerForTest(db);
    await db
      .update(games)
      .set({ status: 'in_progress', quarter: 2, timeRemaining: '4:10' })
      .where(eq(games.id, await weekOneGameId(player)));

    const [first] = (await agendaOf(player)).items;

    expect(first).toMatchObject({
      type: 'first_game',
      reason: 'In progress · Q2 4:10',
      cta: 'Resume',
    });
  });

  it('lists the week game for an account that finished a game in an earlier career', async () => {
    const player = await teamPlayerForTest(db);
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.id, await weekOneGameId(player)));
    await endCareer(db, player.career.id);
    const next = await startCareer(db, player.userId, player.teamId);

    const [first] = (await agendaOf(player, next.seasonId)).items;

    expect(first).toMatchObject({ type: 'game', title: 'Week 1 game' });
  });
});

describe('readAgenda, when the saved games are read', () => {
  it('does not read them while the draft is open or once the season has a result', async () => {
    const snapshot = makeHubSnapshot();

    await readAgenda(db, NO_CAREER_USER, { ...snapshot, results: [], draft: makeDraftBlock() });
    await readAgenda(db, NO_CAREER_USER, snapshot);

    expect(hasFinishedCareerGame).not.toHaveBeenCalled();
  });

  it('reads them for a playable game with no result yet', async () => {
    await readAgenda(db, NO_CAREER_USER, { ...makeHubSnapshot(), results: [] });

    expect(hasFinishedCareerGame).toHaveBeenCalledWith(db, NO_CAREER_USER);
  });
});
