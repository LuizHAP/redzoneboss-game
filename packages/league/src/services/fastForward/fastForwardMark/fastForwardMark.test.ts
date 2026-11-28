import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearMark, isMarkHeld, readMark, takeMark, touchMark } from './fastForwardMark';
import { accountForTest } from '../../../testing/accountForTest';
import { startCareer } from '../../career/startCareer';
import { FAST_FORWARD_LAPSE_MS, type FastForwardMark } from '../types';

const ADMIN = '5c1a0000-0000-4000-8000-0000000000a1';
const OTHER_ADMIN = '5c1a0000-0000-4000-8000-0000000000a2';
const START = new Date('2026-10-27T12:00:00.000Z');

let db: Database;
let careerId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000b1'),
    'team-kc'
  );
  careerId = career.id;
});

function markOf(adminUserId: string, at: Date): FastForwardMark {
  return {
    adminUserId,
    target: { kind: 'superBowl' },
    fromYear: 2026,
    fromWeek: 1,
    startedAt: at.toISOString(),
    touchedAt: at.toISOString(),
  };
}

const later = (ms: number) => new Date(START.getTime() + ms);

describe('the fast-forward mark on a career', () => {
  it('is taken when the career has none, and read back', async () => {
    const taken = await takeMark(db, careerId, markOf(ADMIN, START), START);

    expect(taken).toEqual({ taken: true, replaced: null });
    expect(await readMark(db, careerId)).toEqual(markOf(ADMIN, START));
  });

  it('refuses a second admin while the first holds it', async () => {
    await takeMark(db, careerId, markOf(ADMIN, START), START);

    const second = await takeMark(db, careerId, markOf(OTHER_ADMIN, later(1000)), later(1000));

    expect(second).toEqual({ taken: false, holder: markOf(ADMIN, START) });
    expect((await readMark(db, careerId))?.adminUserId).toBe(ADMIN);
  });

  it('is replaced once it went stale, answering the abandoned one', async () => {
    await takeMark(db, careerId, markOf(ADMIN, START), START);
    const after = later(FAST_FORWARD_LAPSE_MS + 1);

    const taken = await takeMark(db, careerId, markOf(OTHER_ADMIN, after), after);

    expect(taken).toEqual({ taken: true, replaced: markOf(ADMIN, START) });
    expect((await readMark(db, careerId))?.adminUserId).toBe(OTHER_ADMIN);
  });

  it('is kept fresh by each step of its holder only', async () => {
    await takeMark(db, careerId, markOf(ADMIN, START), START);

    expect(await touchMark(db, careerId, OTHER_ADMIN, later(60_000))).toBe(false);
    expect(await touchMark(db, careerId, ADMIN, later(120_000))).toBe(true);

    const mark = await readMark(db, careerId);
    expect(mark?.touchedAt).toBe(later(120_000).toISOString());
    expect(isMarkHeld(mark, later(120_000 + FAST_FORWARD_LAPSE_MS - 1))).toBe(true);
  });

  it("keeps a scenario run's progress with each step, and drops a game no longer attempted", async () => {
    await takeMark(db, careerId, markOf(ADMIN, START), START);

    await touchMark(db, careerId, ADMIN, later(1000), {
      steering: { gameId: 'game-1', tried: 10 },
      steeredGames: 2,
      attempts: 14,
    });
    expect(await readMark(db, careerId)).toEqual({
      ...markOf(ADMIN, START),
      touchedAt: later(1000).toISOString(),
      steering: { gameId: 'game-1', tried: 10 },
      steeredGames: 2,
      attempts: 14,
    });

    await touchMark(db, careerId, ADMIN, later(2000), { steeredGames: 3, attempts: 15 });
    expect(await readMark(db, careerId)).toEqual({
      ...markOf(ADMIN, START),
      touchedAt: later(2000).toISOString(),
      steeredGames: 3,
      attempts: 15,
    });

    await touchMark(db, careerId, ADMIN, later(3000));
    expect(await readMark(db, careerId)).toEqual({
      ...markOf(ADMIN, START),
      touchedAt: later(3000).toISOString(),
      steeredGames: 3,
      attempts: 15,
    });
  });

  it('is cleared by its holder, answering what it was', async () => {
    await takeMark(db, careerId, markOf(ADMIN, START), START);

    expect(await clearMark(db, careerId, OTHER_ADMIN)).toBeNull();
    expect(await clearMark(db, careerId, ADMIN)).toEqual(markOf(ADMIN, START));
    expect(await readMark(db, careerId)).toBeNull();
  });

  it('holds the career until it lapses', () => {
    const mark = markOf(ADMIN, START);

    expect(isMarkHeld(null, START)).toBe(false);
    expect(isMarkHeld(mark, later(FAST_FORWARD_LAPSE_MS - 1))).toBe(true);
    expect(isMarkHeld(mark, later(FAST_FORWARD_LAPSE_MS))).toBe(false);
  });
});
