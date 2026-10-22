import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getRoster } from './getRoster';

import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

describe("the player's roster", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the player's own team, grouped by status, with its counts", async () => {
    const player = await teamPlayerForTest(db);
    const onTeam = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, player.teamId));

    const { roster, rosterCounts } = await getRoster(player);

    expect(roster.all.map((p) => p.id).sort()).toEqual(onTeam.map((p) => p.id).sort());
    expect(rosterCounts?.total).toBe(onTeam.length);
  });

  it("shows the career's own statuses and team, not another career's", async () => {
    const player = await teamPlayerForTest(db);
    const other = await careerForTest(db, player.teamId);
    const [moved, benched] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, player.teamId), eq(players.status, 'active')))
      .limit(2);
    const ofCareer = (careerId: string, playerId: string) =>
      and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId));
    await db
      .update(careerPlayers)
      .set({ teamId: null })
      .where(ofCareer(player.career.id, moved!.id));
    await db
      .update(careerPlayers)
      .set({ status: 'inactive' })
      .where(ofCareer(player.career.id, benched!.id));
    await db
      .update(careerPlayers)
      .set({ status: 'injured_reserve' })
      .where(ofCareer(other.id, benched!.id));

    const { roster } = await getRoster(player);

    expect(roster.all.map((p) => p.id)).not.toContain(moved!.id);
    expect(roster.inactive.map((p) => p.id)).toContain(benched!.id);
    expect(roster.injuredReserve.map((p) => p.id)).not.toContain(benched!.id);
  });
});
