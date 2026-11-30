import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { createRosterService } from './createRosterService';
import { careerForInjuries, hurtInWeek, injuryForTest } from '../../testing/injuriesForTest';
import { initTestDatabase } from '../../testing/testDatabase';

vi.mock('../injury/placeOnInjuredReserve', () => ({
  markInjuredReserve: vi.fn().mockRejectedValue(new Error('the week was not saved')),
}));

describe('placing a player on injured reserve', () => {
  it('leaves his status alone when the week he went there cannot be saved', async () => {
    const db = await initTestDatabase();
    const { career, playerIds } = await careerForInjuries(db);
    await hurtInWeek(db, career, 2, [injuryForTest(playerIds[0]!, { weeks: 6 })]);

    await expect(
      createRosterService(db, { careerId: career.id }).updatePlayerStatus(
        playerIds[0]!,
        career.teamId,
        'injured_reserve'
      )
    ).rejects.toThrow('the week was not saved');

    const [row] = await db
      .select()
      .from(careerPlayers)
      .where(and(eq(careerPlayers.careerId, career.id), eq(careerPlayers.playerId, playerIds[0]!)));
    expect(row!.status).not.toBe('injured_reserve');
  });
});
