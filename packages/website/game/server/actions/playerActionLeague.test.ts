import type { Database } from '@endzone/database/types';
import { startedLeagueForTest } from '@endzone/league/testing/leagueForTest';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { playerAction } from './playerAction';

import { healOverdueLeagueWeek } from '@game/server/league/healOverdueLeagueWeek';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

vi.mock('@game/server/league/healOverdueLeagueWeek', () => ({
  healOverdueLeagueWeek: vi.fn(async () => ({ closed: true })),
}));

const MEMBER = '7a1c2b3a-0000-4000-8000-0000000000b1';
const FRIEND = '7a1c2b3a-0000-4000-8000-0000000000b2';
const SOLO = '7a1c2b3a-0000-4000-8000-0000000000b3';
const schema = z.object({});

describe('a player action in a friends league', () => {
  let db: Database;
  let leagueId: string;
  const change = vi.fn(async () => 'done');

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, MEMBER, 'team-gb');
    await signUpForTest(db, FRIEND);
    await signUpForTest(db, SOLO, 'team-dal');
    ({ leagueId } = await startedLeagueForTest(db, {
      ownerId: MEMBER,
      seats: [
        { userId: MEMBER, teamId: 'team-kc' },
        { userId: FRIEND, teamId: 'team-sf' },
      ],
    }));
  });

  it('refuses a solo-only action to a league member before the change runs', async () => {
    signInForTest(MEMBER);

    expect(await playerAction(schema, change, { soloOnly: true })({})).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Não disponível em uma liga com amigos.',
    });
    expect(change).not.toHaveBeenCalled();
  });

  it('runs a solo-only action for a player with no league', async () => {
    signInForTest(SOLO);

    expect(await playerAction(schema, change, { soloOnly: true })({})).toEqual({
      ok: true,
      data: 'done',
    });
  });

  it('runs an action that is not solo-only for a league member', async () => {
    signInForTest(MEMBER);

    expect(await playerAction(schema, change)({})).toEqual({ ok: true, data: 'done' });
  });

  it('awaits the heal of an overdue league before the change', async () => {
    await db.execute(
      sql`update leagues set deadline_at = now() - interval '1 minute' where id = ${leagueId}`
    );
    const order: string[] = [];
    vi.mocked(healOverdueLeagueWeek).mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push('heal');
      return { closed: true };
    });
    signInForTest(MEMBER);

    await playerAction(schema, async () => {
      order.push('change');
      return 'done';
    })({});

    expect(order).toEqual(['heal', 'change']);
  });

  it('does not heal before the deadline', async () => {
    signInForTest(MEMBER);

    await playerAction(schema, change)({});

    expect(healOverdueLeagueWeek).not.toHaveBeenCalled();
  });
});
