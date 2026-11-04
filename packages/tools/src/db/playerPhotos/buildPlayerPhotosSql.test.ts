import { players } from '@endzone/database/schema/schema';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { buildPlayerPhotosSql, playerPhotosOf } from './buildPlayerPhotosSql';
import type { RosterEntry } from '../realRosters/types';

import { initTestDatabase } from '@/tests/testDatabase';

const entry = (id: string, headshot: string | undefined): RosterEntry => ({
  id,
  teamId: 'team-kc',
  status: 'active',
  source: headshot === undefined ? {} : { headshot_url: headshot },
});

describe('playerPhotosOf', () => {
  it('keeps the players that have a link, in id order, one per player', () => {
    expect(
      playerPhotosOf([
        entry('b', 'https://img/b'),
        entry('a', ' https://img/a '),
        entry('c', ''),
        entry('d', undefined),
        entry('b', 'https://img/b'),
      ])
    ).toEqual([
      { id: 'a', photoUrl: 'https://img/a' },
      { id: 'b', photoUrl: 'https://img/b' },
    ]);
  });
});

describe('buildPlayerPhotosSql', () => {
  it('sets the link of the players it names and leaves the others', async () => {
    const db = await initTestDatabase();
    await db.update(players).set({ photoUrl: null });
    const [first, second, third] = await db.select().from(players).limit(3);

    const migration = buildPlayerPhotosSql([
      { id: first!.id, photoUrl: "https://img/o'neil" },
      { id: second!.id, photoUrl: 'https://img/second' },
    ]);
    await db.execute(sql.raw(migration));

    const rows = await db.select({ id: players.id, photoUrl: players.photoUrl }).from(players);
    const byId = new Map(rows.map((row) => [row.id, row.photoUrl]));
    expect(byId.get(first!.id)).toBe("https://img/o'neil");
    expect(byId.get(second!.id)).toBe('https://img/second');
    expect(byId.get(third!.id)).toBeNull();
  });
});
