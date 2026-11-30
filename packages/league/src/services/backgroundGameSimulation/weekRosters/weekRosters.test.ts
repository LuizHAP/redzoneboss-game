import { injuries } from '@endzone/database/schema/injuries';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { loadWeekRosters } from './weekRosters';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../../testing/injuriesForTest';
import { initTestDatabase } from '../../../testing/testDatabase';

describe('loadWeekRosters and injuries', () => {
  it('leaves out a player with an open injury, keeps him once healed, and names the career', async () => {
    const db = await initTestDatabase();
    const { career, playerIds } = await careerForInjuries(db);
    await hurtInWeek(db, career, 2, [injuryForTest(playerIds[0]!)]);

    const hurt = await loadWeekRosters(db, career.seasonId, [career.teamId]);
    await db.update(injuries).set({ status: 'healed' }).where(eq(injuries.careerId, career.id));
    const healed = await loadWeekRosters(db, career.seasonId, [career.teamId]);

    const ids = (rosters: typeof hurt) => rosters.activeByTeam.get(career.teamId)!.map((p) => p.id);
    expect(ids(hurt)).not.toContain(playerIds[0]);
    expect(ids(healed)).toContain(playerIds[0]);
    expect(hurt.careerId).toBe(career.id);
  });

  it('reads no injury for a base-season scope', async () => {
    const db = await initTestDatabase();
    const { rows } = (await db.execute(
      `select id from seasons where career_id is null limit 1` as never
    )) as unknown as { rows: Array<{ id: string }> };

    const rosters = await loadWeekRosters(db, rows[0]!.id, ['team-gb']);

    expect(rosters.careerId).toBeNull();
    expect(rosters.activeByTeam.get('team-gb')!.length).toBeGreaterThan(40);
  });
});
