import { players } from '@endzone/database/schema/schema';
import { prepareTeamRoster } from '@endzone/league/services/instantGame/prepareTeamRoster';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

// The instant simulation picked the WR3 as the best WR that was not the
// WR2, so the WR1 played twice and the team's third receiver never did.
describe('the starters of an instantly simulated game', () => {
  it('put the three best receivers in WR1, WR2 and WR3', async () => {
    const db = await initTestDatabase();
    const receivers = await db
      .select()
      .from(players)
      .where(
        and(eq(players.teamId, 'team-kc'), eq(players.position, 'WR'), eq(players.status, 'active'))
      );
    expect(receivers.length).toBeGreaterThanOrEqual(3);

    const { starters } = await prepareTeamRoster(db, 'team-kc');

    const picked = [starters.offense.wr1, starters.offense.wr2, starters.offense.wr3];
    expect(new Set(picked).size).toBe(3);
    const ratingOf = new Map(receivers.map((p) => [p.id, p.overallRating]));
    const bestThree = receivers
      .map((p) => p.overallRating)
      .sort((a, b) => b - a)
      .slice(0, 3);
    expect(picked.map((id) => ratingOf.get(id ?? ''))).toEqual(bestThree);
  });
});
