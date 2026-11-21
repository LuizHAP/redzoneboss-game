import { careers } from '@endzone/database/schema/careers';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { eq } from 'drizzle-orm';

import { offseasonSeed } from '../../domains/offseason/offseasonSeed';
import { planTradeProposals } from '../../domains/trade/planTradeProposals/planTradeProposals';
import { TRADE_DEADLINE_WEEK } from '../../domains/trade/tradeThresholds/tradeThresholds';
import type { TradeRosterPlayer } from '../../domains/trade/types';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readLeaguePlayers } from '../../repositories/market/marketRows';
import {
  insertTrade,
  playersTradedInWeek,
  readPendingTrades,
  setTradeStatus,
} from '../../repositories/trade/tradeRows';

// The weekly close: waiting proposals that are due expire, all of them at the deadline, and before
// it some of the other teams propose a trade to the coach.
export async function runWeekTrades(tx: Database, seasonId: string, week: number): Promise<number> {
  const [season] = await tx.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season || season.careerId === null || season.status !== 'regular') return 0;
  const [career] = await tx.select().from(careers).where(eq(careers.id, season.careerId)).limit(1);
  if (!career || career.status !== 'active') return 0;

  const pending = await readPendingTrades(tx, career.id);
  const due = pending.filter(
    (trade) =>
      week >= TRADE_DEADLINE_WEEK ||
      (trade.expiresAfterWeek !== null && trade.expiresAfterWeek <= week)
  );
  await setTradeStatus(
    tx,
    due.map((trade) => trade.id),
    'expired'
  );
  if (week >= TRADE_DEADLINE_WEEK) return 0;

  const [rules, league, excluded] = await Promise.all([
    new DrizzleLeagueRulesRepository(tx).getRules(),
    readLeaguePlayers(tx, career.id),
    playersTradedInWeek(tx, career.id, seasonId, week),
  ]);
  const byTeam = new Map<string, TradeRosterPlayer[]>();
  for (const player of league) {
    if (player.teamId === null) continue;
    const roster = byTeam.get(player.teamId) ?? [];
    roster.push({ ...player, renewalSalary: null });
    byTeam.set(player.teamId, roster);
  }
  const waiting = new Set(pending.filter((t) => !due.includes(t)).map((t) => t.teamId));
  const proposals = planTradeProposals(
    {
      coach: {
        teamId: career.teamId,
        players: byTeam.get(career.teamId) ?? [],
        payrollMode: 'current',
      },
      teams: [...byTeam]
        .filter(([teamId]) => teamId !== career.teamId)
        .map(([teamId, players]) => ({ teamId, players, hasPending: waiting.has(teamId) })),
      cap: rules.salaryCap,
      minimumSalary: rules.veteranMinimumSalary,
      excluded,
    },
    createRandomGenerator(offseasonSeed(`trade:${career.id}:${seasonId}:${week}`))
  );
  for (const proposal of proposals) {
    await insertTrade(tx, {
      careerId: career.id,
      seasonId,
      week,
      teamId: proposal.teamId,
      proposedBy: 'ai',
      status: 'pending',
      expiresAfterWeek: Math.min(week + 1, TRADE_DEADLINE_WEEK),
      players: [
        { playerId: proposal.offer, fromTeamId: proposal.teamId },
        { playerId: proposal.ask, fromTeamId: career.teamId },
      ],
    });
  }
  return proposals.length;
}
