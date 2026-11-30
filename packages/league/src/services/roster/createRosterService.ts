import type { Database } from '@endzone/database/types';

import { RosterService } from './rosterService';
import { RosterValidationService } from './rosterValidationService';
import { SalaryCapService } from './salaryCapService';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { BASE_ROSTER } from '../../repositories/roster/rosterOf';
import type { RosterScope } from '../../repositories/roster/types';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';
import { createInjuryGate } from '../injury/injuryGate';

export function createRosterService(
  db: Database,
  scope: RosterScope = BASE_ROSTER,
  inTransaction = false
): RosterService {
  const playerRepo = new DrizzlePlayerRepository(db, scope);
  const leagueRulesRepo = new DrizzleLeagueRulesRepository(db);
  const injuryGate = scope.careerId === null ? undefined : createInjuryGate(db, scope.careerId);
  return new RosterService(
    playerRepo,
    new DrizzleTeamRepository(db),
    new SalaryCapService(playerRepo, leagueRulesRepo),
    new RosterValidationService(playerRepo, leagueRulesRepo, injuryGate),
    leagueRulesRepo,
    injuryGate,
    scope.careerId === null || inTransaction
      ? undefined
      : (work) => db.transaction((tx) => work(createRosterService(tx, scope, true)))
  );
}
