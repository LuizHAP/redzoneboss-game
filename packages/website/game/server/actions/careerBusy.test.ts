import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import {
  clearMark,
  takeMark,
} from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { FAST_FORWARD_LAPSE_MS } from '@endzone/league/services/fastForward/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceWeek } from './season/advanceWeek';

import type { TeamPlayer } from '@game/server/session/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const ADMIN = '7a1c2b3a-0000-4000-8000-0000000096c1';

// While an admin fast-forwards a career, its owner changing anything would break the week the run
// is closing.
describe("a career an admin is fast-forwarding, seen by its owner's actions", () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  async function holdCareer(touchedAt: Date) {
    await takeMark(
      db,
      player.career.id,
      {
        adminUserId: ADMIN,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: touchedAt.toISOString(),
        touchedAt: touchedAt.toISOString(),
      },
      touchedAt
    );
  }

  const weekOf = async () =>
    (await db.select().from(seasons).where(eq(seasons.id, player.career.seasonId)))[0]!.currentWeek;

  it('refuses every action with career_busy and changes nothing', async () => {
    await holdCareer(new Date());

    expect(await advanceWeek({ week: 1 })).toEqual({
      ok: false,
      error: 'career_busy',
      message: 'Your career is being updated, try again in a few minutes',
    });
    expect(await weekOf()).toBe(1);
  });

  it('lets the owner act again once the run ends', async () => {
    await holdCareer(new Date());
    await clearMark(db, player.career.id, ADMIN);

    expect(await advanceWeek({ week: 1 })).toMatchObject({ ok: false, error: 'not_allowed' });
  });

  it('lets the owner act again once an abandoned run lapses', async () => {
    await holdCareer(new Date(Date.now() - FAST_FORWARD_LAPSE_MS - 1000));

    expect(await advanceWeek({ week: 1 })).toMatchObject({ ok: false, error: 'not_allowed' });
    const [career] = await db.select().from(careers).where(eq(careers.id, player.career.id));
    expect(career?.fastForward).not.toBeNull();
  });
});
