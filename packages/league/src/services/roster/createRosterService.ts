import type { Database } from '@endzone/database/types';

import { RosterService } from './rosterService';
import { RosterValidationService } from './rosterValidationService';
import { SalaryCapService } from './salaryCapService';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { DrizzleTeamRepository } from '../../repositories/team/drizzleTeamRepository';

export function createRosterService(db: Database): RosterService {
  const playerRepo = new DrizzlePlayerRepository(db);
  const leagueRulesRepo = new DrizzleLeagueRulesRepository(db);
  return new RosterService(
    playerRepo,
    new DrizzleTeamRepository(db),
    new SalaryCapService(playerRepo, leagueRulesRepo),
    new RosterValidationService(playerRepo, leagueRulesRepo),
    leagueRulesRepo
  );
}
