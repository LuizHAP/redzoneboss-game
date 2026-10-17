import type { LeagueRules } from '@endzone/database/schema/leagueRules';

/**
 * Repository interface for the league rules (salary cap, roster limits, season format).
 */
export interface ILeagueRulesRepository {
  /**
   * Read a rule set. Throws when it does not exist: a rule must never fall back to a constant.
   * @param id - Rule set ID, 'default' for the league every game uses today
   */
  getRules(id?: string): Promise<LeagueRules>;
}
