import { seasons } from '@endzone/database/schema/seasons';
import { describe, expect, it } from 'vitest';

import { getPlayoffSeeding } from './getPlayoffSeeding';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

describe('the playoff seeding', () => {
  it('is seven seeds a conference, the four division winners first', async () => {
    const db = await openServerTestDatabase();
    const [season] = await db.select().from(seasons);

    const { afc, nfc } = await getPlayoffSeeding(season!.id);

    for (const conference of [afc, nfc]) {
      expect(conference.map((team) => team.seed)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(conference.slice(0, 4).every((team) => team.type === 'division_winner')).toBe(true);
    }
    expect(afc.every((team) => team.conference === 'AFC')).toBe(true);
    expect(nfc.every((team) => team.conference === 'NFC')).toBe(true);
  });
});
