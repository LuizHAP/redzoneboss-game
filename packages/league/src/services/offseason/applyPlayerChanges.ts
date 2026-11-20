import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import type { PlayerChange } from '../../domains/offseason/planOffseason/types';

// One statement for the whole career: the pooler runs a single query at a time.
export async function applyPlayerChanges(
  tx: Database,
  careerId: string,
  changes: PlayerChange[]
): Promise<void> {
  if (changes.length === 0) return;
  const rows = sql.join(
    changes.map(
      (c) =>
        sql`(${c.player.playerId}::text, ${c.age}::integer, ${c.experience}::integer, ${c.ratingAfter}::integer, ${c.contractYears}::integer, ${c.salary ?? null}::double precision)`
    ),
    sql`, `
  );
  await tx.execute(sql`
    update ${careerPlayers}
    set age = change.age, experience = change.experience,
      overall_rating = change.rating, contract_years = change.contract_years,
      salary = coalesce(change.salary, ${careerPlayers.salary})
    from (values ${rows}) as change (player_id, age, experience, rating, contract_years, salary)
    where ${careerPlayers.careerId} = ${careerId} and ${careerPlayers.playerId} = change.player_id
  `);
}
