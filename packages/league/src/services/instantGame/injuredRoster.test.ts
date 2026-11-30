import { injuries } from '@endzone/database/schema/injuries';
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { prepareTeamRoster } from './prepareTeamRoster';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase } from '../../testing/testDatabase';

describe('prepareTeamRoster and injuries', () => {
  it('leaves out a player with an open injury and keeps him once healed', async () => {
    const db = await initTestDatabase();
    const { career, playerIds } = await careerForInjuries(db);
    await hurtInWeek(db, career, 2, [injuryForTest(playerIds[0]!)]);
    const scope = { careerId: career.id };

    const hurt = await prepareTeamRoster(db, career.teamId, scope);
    await db.update(injuries).set({ status: 'healed' }).where(eq(injuries.careerId, career.id));
    const healed = await prepareTeamRoster(db, career.teamId, scope);

    expect(hurt.players.map((p) => p.id)).not.toContain(playerIds[0]);
    expect(Object.values(hurt.starters.offense)).not.toContain(playerIds[0]);
    expect(healed.players.map((p) => p.id)).toContain(playerIds[0]);
  });

  it('reads no injury for a scope with no career', async () => {
    const db = await initTestDatabase();

    const roster = await prepareTeamRoster(db, 'team-gb');

    expect(roster.players.length).toBeGreaterThan(40);
  });

  it('fills the quarterback slot with a healthy player when every quarterback is hurt', async () => {
    const db = await initTestDatabase();
    const { career, playerIds } = await careerForInjuries(db);
    const { rows } = (await db.execute(
      sql`select id from players where career_id is null and team_id = ${career.teamId} and position = 'QB'`
    )) as unknown as { rows: Array<{ id: string }> };
    await hurtInWeek(
      db,
      career,
      2,
      rows.map((row) => injuryForTest(row.id, { position: 'QB' }))
    );
    expect(playerIds.length).toBeGreaterThan(0);

    const roster = await prepareTeamRoster(db, career.teamId, { careerId: career.id });

    const qb = roster.starters.offense.qb;
    expect(qb).not.toBe('');
    expect(roster.players.find((player) => player.id === qb)).toBeDefined();
  });
});
