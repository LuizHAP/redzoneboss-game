import { eq } from 'drizzle-orm';

import type { ILeagueRulesRepository } from './iLeagueRulesRepository';

import type { Database } from '@/db/connection';
import type { LeagueRules } from '@/db/schema/leagueRules';
import { leagueRules } from '@/db/schema/leagueRules';

/**
 * Drizzle ORM implementation of ILeagueRulesRepository.
 */
export class DrizzleLeagueRulesRepository implements ILeagueRulesRepository {
  constructor(private readonly db: Database) {}

  async getRules(id = 'default'): Promise<LeagueRules> {
    const result = await this.db.select().from(leagueRules).where(eq(leagueRules.id, id)).limit(1);
    const rules = result[0];
    if (!rules) throw new Error(`League rules '${id}' not found`);
    return rules;
  }
}
