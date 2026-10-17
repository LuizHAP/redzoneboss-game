import { players } from '@endzone/database/schema/players';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getFranchiseRoster } from './getFranchiseRoster';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe("a franchise's roster", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase();
  });

  it("is the team's players only, by position", async () => {
    const [team] = await db.select({ id: teams.id }).from(teams).limit(1);
    const onTeam = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.teamId, team!.id));

    const roster = await getFranchiseRoster(team!.id);

    expect(roster.map((player) => player.id).sort()).toEqual(onTeam.map((row) => row.id).sort());
    const positions = roster.map((player) => player.position);
    expect(positions).toEqual([...positions].sort());
    expect(roster[0]).toEqual({
      id: expect.any(String),
      firstName: expect.any(String),
      lastName: expect.any(String),
      position: expect.any(String),
      number: expect.any(Number),
      overallRating: expect.any(Number),
    });
  });
});
