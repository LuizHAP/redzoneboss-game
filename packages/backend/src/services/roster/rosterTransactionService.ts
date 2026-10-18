import type { ILeagueRulesRepository } from '@endzone/league/repositories/leagueRules/iLeagueRulesRepository';
import type { IPlayerRepository } from '@endzone/league/repositories/player/iPlayerRepository';
import type { ITeamRepository } from '@endzone/league/repositories/team/iTeamRepository';

import { TradeValidationService } from './tradeValidationService';
import { TransactionExecutionService } from './transactionExecutionService';

import { ApiError } from '@/middleware/errorHandler';

export interface SignPlayerRequest {
  playerId: string;
  salary: number;
  contractYears: number;
}

export interface TradeRequest {
  targetTeamId: string;
  outgoingPlayerIds: string[];
  incomingPlayerIds: string[];
}

export class RosterTransactionError extends ApiError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'RosterTransactionError';
  }
}

/**
 * RosterTransactionService - Orchestration layer for player transactions
 *
 * Delegates to specialized services:
 * - TradeValidationService: trade validation logic
 * - TransactionExecutionService: atomic database operations
 */
export class RosterTransactionService {
  constructor(
    private readonly playerRepo: IPlayerRepository,
    private readonly teamRepo: ITeamRepository,
    private readonly tradeValidationService: TradeValidationService,
    private readonly transactionExecutionService: TransactionExecutionService,
    private readonly leagueRulesRepository: ILeagueRulesRepository
  ) {}

  async signPlayer(teamId: string, request: SignPlayerRequest) {
    const { playerId, salary, contractYears } = request;

    const team = await this.teamRepo.findById(teamId);
    if (!team) throw new RosterTransactionError(`Team with ID '${teamId}' not found`);

    const player = await this.playerRepo.findById(playerId);
    if (!player) throw new RosterTransactionError(`Player with ID '${playerId}' not found`);

    if (player.teamId !== null && player.status !== 'free_agent') {
      throw new RosterTransactionError(
        `Player '${player.firstName} ${player.lastName}' is not a free agent`
      );
    }

    const rules = await this.leagueRulesRepository.getRules();
    const { currentSalary } = await this.transactionExecutionService.calculateSalaryImpact(teamId);
    const newTotalSalary = currentSalary + salary;

    if (newTotalSalary > rules.salaryCap) {
      const overage = newTotalSalary - rules.salaryCap;
      throw new RosterTransactionError(
        `Signing this player would exceed salary cap by $${overage.toLocaleString()}. ` +
          `Current cap space: $${(rules.salaryCap - currentSalary).toLocaleString()}`
      );
    }

    const activePlayers = await this.playerRepo.findByTeamIdAndStatus(teamId, 'active');
    if (activePlayers.length >= rules.activeRosterLimit) {
      throw new RosterTransactionError(
        `Cannot sign player. Active roster limit (${rules.activeRosterLimit}) reached.`
      );
    }

    const updatedPlayer = await this.transactionExecutionService.executeSign(playerId, {
      teamId,
      salary,
      contractYears,
      status: 'active',
    });

    return {
      player: updatedPlayer,
      team,
      contract: { salary, years: contractYears, totalValue: salary * contractYears },
      salaryCap: {
        previousCapSpace: rules.salaryCap - currentSalary,
        newCapSpace: rules.salaryCap - newTotalSalary,
        capUsed: newTotalSalary,
      },
    };
  }

  async releasePlayer(teamId: string, playerId: string) {
    const team = await this.teamRepo.findById(teamId);
    if (!team) throw new RosterTransactionError(`Team with ID '${teamId}' not found`);

    const player = await this.playerRepo.findById(playerId);
    if (!player || player.teamId !== teamId) {
      throw new RosterTransactionError(
        `Player with ID '${playerId}' not found on team '${teamId}'`
      );
    }

    const releasedSalary = player.salary || 0;
    await this.transactionExecutionService.executeRelease(playerId);

    const rules = await this.leagueRulesRepository.getRules();
    const { currentSalary: newTotalSalary } =
      await this.transactionExecutionService.calculateSalaryImpact(teamId);

    return {
      player: {
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        position: player.position,
      },
      salaryCap: {
        salaryFreed: releasedSalary,
        newCapSpace: rules.salaryCap - newTotalSalary,
        capUsed: newTotalSalary,
      },
    };
  }

  async tradePlayers(sourceTeamId: string, request: TradeRequest) {
    const validationResult = await this.tradeValidationService.validateTrade(sourceTeamId, request);

    if (!validationResult.valid) {
      throw new RosterTransactionError(
        `Trade validation failed: ${validationResult.errors.join(', ')}`
      );
    }

    const { sourceTeam, targetTeam, outgoingPlayers, incomingPlayers } = validationResult;

    const rules = await this.leagueRulesRepository.getRules();
    const outgoingSalary = outgoingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);
    const incomingSalary = incomingPlayers.reduce((sum, p) => sum + (p.salary || 0), 0);

    await this.transactionExecutionService.executeTrade({
      outgoingPlayers: request.outgoingPlayerIds.map((id) => ({
        playerId: id,
        newTeamId: request.targetTeamId,
      })),
      incomingPlayers: request.incomingPlayerIds.map((id) => ({
        playerId: id,
        newTeamId: sourceTeamId,
      })),
    });

    return {
      sourceTeam: { id: sourceTeam.id, name: sourceTeam.name },
      targetTeam: { id: targetTeam.id, name: targetTeam.name },
      playersTraded: {
        outgoing: outgoingPlayers.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          position: p.position,
          salary: p.salary || 0,
        })),
        incoming: incomingPlayers.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          position: p.position,
          salary: p.salary || 0,
        })),
      },
      salaryCap: {
        source: {
          previousCapUsed: outgoingSalary,
          newCapUsed: incomingSalary,
          capSpace: rules.salaryCap - incomingSalary,
        },
        target: {
          previousCapUsed: incomingSalary,
          newCapUsed: outgoingSalary,
          capSpace: rules.salaryCap - outgoingSalary,
        },
      },
    };
  }
}
