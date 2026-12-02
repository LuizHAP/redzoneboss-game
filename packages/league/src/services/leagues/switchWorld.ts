import type { Database } from '@endzone/database/types';

import { selectSeatOf, setPlaying } from '../../repositories/leagues/leagueSeatRows';
import { readActiveCareer } from '../career/readActiveCareer';

export async function switchWorld(
  db: Database,
  input: { userId: string; world: 'league' | 'solo' }
): Promise<
  | { status: 'switched'; world: 'league' | 'solo' }
  | { status: 'refused'; reason: 'not_found' | 'no_solo_career' }
> {
  return db.transaction(async (tx) => {
    const seat = await selectSeatOf(tx, input.userId);
    if (seat === null) return { status: 'refused', reason: 'not_found' };
    if (input.world === 'solo' && (await readActiveCareer(tx, input.userId)) === null) {
      return { status: 'refused', reason: 'no_solo_career' };
    }
    await setPlaying(tx, input.userId, input.world === 'league');
    return { status: 'switched', world: input.world };
  });
}
