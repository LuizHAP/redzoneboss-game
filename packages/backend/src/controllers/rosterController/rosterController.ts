import { DrizzleLeagueRulesRepository } from '@endzone/league/repositories/leagueRules/drizzleLeagueRulesRepository';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { RosterValidationService } from '@endzone/league/services/roster/rosterValidationService';
import { SalaryCapService } from '@endzone/league/services/roster/salaryCapService';
import { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { BadRequestError } from '@/middleware/errorHandler';
import { RosterService, RosterTransactionService } from '@/services/roster/roster';
import { TradeValidationService } from '@/services/roster/tradeValidationService';
import { TransactionExecutionService } from '@/services/roster/transactionExecutionService';

/**
 * Helper function to get roster service instance
 */
function getRosterService(): RosterService {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const playerRepo = new DrizzlePlayerRepository(db);
  const teamRepo = new DrizzleTeamRepository(db);
  const leagueRulesRepo = new DrizzleLeagueRulesRepository(db);
  const salaryCapService = new SalaryCapService(playerRepo, leagueRulesRepo);
  const rosterValidationService = new RosterValidationService(playerRepo, leagueRulesRepo);

  return new RosterService(
    playerRepo,
    teamRepo,
    salaryCapService,
    rosterValidationService,
    leagueRulesRepo
  );
}

/**
 * Helper function to get roster transaction service instance
 */
function getRosterTransactionService(): RosterTransactionService {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');

  const playerRepo = new DrizzlePlayerRepository(db);
  const teamRepo = new DrizzleTeamRepository(db);
  const leagueRulesRepo = new DrizzleLeagueRulesRepository(db);
  const tradeValidationService = new TradeValidationService(playerRepo, teamRepo, leagueRulesRepo);
  const transactionExecutionService = new TransactionExecutionService(playerRepo);

  return new RosterTransactionService(
    playerRepo,
    teamRepo,
    tradeValidationService,
    transactionExecutionService,
    leagueRulesRepo
  );
}

/**
 * Get team roster with salary cap information
 * @route GET /api/rosters/:teamId
 */
export async function getTeamRoster(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }

  const service = getRosterService();
  const result = await service.getTeamRoster({ teamId, includeSalary: true, includeCounts: true });

  res.json({
    success: true,
    data: {
      team: result.team,
      roster: result.roster,
      rosterCounts: result.rosterCounts,
      salaryCap: result.salaryCap,
    },
  });
}

/**
 * Update player status (active, inactive, IR, practice squad)
 * @route PUT /api/rosters/:teamId/players/:playerId/status
 */
export async function updatePlayerStatus(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId, playerId } = req.params;
  if (!teamId || !playerId) {
    throw BadRequestError('Team ID and Player ID are required');
  }
  const { status } = req.body;

  const service = getRosterService();
  const result = await service.updatePlayerStatus(playerId, teamId, status);

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Get team lineup (starters by position)
 * @route GET /api/rosters/:teamId/lineup
 */
export async function getTeamLineup(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }

  const service = getRosterService();
  const result = await service.getTeamLineup(teamId);

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Update lineup (set starters and depth chart)
 * @route PUT /api/rosters/:teamId/lineup
 */
export async function updateTeamLineup(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { starterIds, depthChart } = req.body;

  const service = getRosterService();
  const result = await service.updateLineup(teamId, { starterIds, depthChart });

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Sign a free agent player
 * @route POST /api/rosters/:teamId/transactions/sign
 */
export async function signPlayer(req: Request, res: Response): Promise<void> {
  initDatabase();

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { playerId, salary, contractYears } = req.body;

  // Validate input
  if (!playerId) {
    throw BadRequestError('playerId is required');
  }
  if (!salary || salary <= 0) {
    throw BadRequestError('Valid salary is required');
  }
  if (!contractYears || contractYears <= 0) {
    throw BadRequestError('Valid contractYears is required');
  }

  const service = getRosterTransactionService();
  const result = await service.signPlayer(teamId, { playerId, salary, contractYears });

  res.status(201).json({
    success: true,
    data: {
      message: `Successfully signed ${result.player.firstName} ${result.player.lastName} to ${result.team.name}`,
      player: result.player,
      contract: result.contract,
      salaryCap: result.salaryCap,
    },
  });
}

/**
 * Release a player (make them a free agent)
 * @route POST /api/rosters/:teamId/transactions/release
 */
export async function releasePlayer(req: Request, res: Response): Promise<void> {
  initDatabase();

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { playerId } = req.body;

  if (!playerId) {
    throw BadRequestError('playerId is required');
  }

  const service = getRosterTransactionService();
  const result = await service.releasePlayer(teamId, playerId);

  res.json({
    success: true,
    data: {
      message: `Released ${result.player.name} from team`,
      player: result.player,
      salaryCap: result.salaryCap,
    },
  });
}

/**
 * Trade players between teams
 * @route POST /api/rosters/:teamId/transactions/trade
 */
export async function tradePlayer(req: Request, res: Response): Promise<void> {
  initDatabase();

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }
  const { targetTeamId, outgoingPlayerIds, incomingPlayerIds } = req.body;

  // Validate input
  if (!targetTeamId) {
    throw BadRequestError('targetTeamId is required');
  }
  if (!outgoingPlayerIds || !Array.isArray(outgoingPlayerIds) || outgoingPlayerIds.length === 0) {
    throw BadRequestError('outgoingPlayerIds must be a non-empty array');
  }
  if (!incomingPlayerIds || !Array.isArray(incomingPlayerIds) || incomingPlayerIds.length === 0) {
    throw BadRequestError('incomingPlayerIds must be a non-empty array');
  }

  const service = getRosterTransactionService();
  const result = await service.tradePlayers(teamId, {
    targetTeamId,
    outgoingPlayerIds,
    incomingPlayerIds,
  });

  res.json({
    success: true,
    data: {
      message: 'Trade completed successfully',
      trade: {
        sourceTeam: {
          id: result.sourceTeam.id,
          name: result.sourceTeam.name,
          playersTraded: result.playersTraded.outgoing,
          playersReceived: result.playersTraded.incoming,
          salaryCap: result.salaryCap.source,
        },
        targetTeam: {
          id: result.targetTeam.id,
          name: result.targetTeam.name,
          playersTraded: result.playersTraded.incoming,
          playersReceived: result.playersTraded.outgoing,
          salaryCap: result.salaryCap.target,
        },
      },
    },
  });
}

/**
 * Get free agents
 * @route GET /api/rosters/free-agents
 */
export async function getFreeAgents(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { position } = req.query;

  const service = getRosterService();
  const result = await service.getFreeAgents(position as string | undefined);

  res.json({
    success: true,
    data: result,
  });
}

/**
 * Get salary cap information for a team
 * @route GET /api/rosters/:teamId/salary-cap
 */
export async function getSalaryCap(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { teamId } = req.params;
  if (!teamId) {
    throw BadRequestError('Team ID is required');
  }

  const service = getRosterService();
  const result = await service.getSalaryCap(teamId);

  res.json({
    success: true,
    data: result,
  });
}
