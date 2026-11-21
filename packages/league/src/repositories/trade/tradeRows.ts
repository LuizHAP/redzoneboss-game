import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careerTradePlayers, careerTrades } from '@endzone/database/schema/careerTrades';
import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { TradePartner, TradeSquad } from '@endzone/shared/types/trade';
import { and, eq, inArray, or, sql } from 'drizzle-orm';

export interface TradeMove {
  playerId: string;
  teamId: string;
  squad: TradeSquad;
}

export interface NewTrade {
  careerId: string;
  seasonId: string;
  week: number;
  teamId: string;
  proposedBy: 'coach' | 'ai';
  status: 'pending' | 'accepted';
  expiresAfterWeek: number | null;
  players: { playerId: string; fromTeamId: string }[];
}

export interface PendingTrade {
  id: string;
  teamId: string;
  week: number;
  expiresAfterWeek: number | null;
  players: { playerId: string; fromTeamId: string }[];
}

export async function readTradeTeams(db: Database, seasonId: string): Promise<TradePartner[]> {
  const rows = await db
    .select({
      teamId: teams.id,
      city: teams.city,
      name: teams.name,
      abbreviation: teams.abbreviation,
      wins: teamStats.wins,
      losses: teamStats.losses,
      ties: teamStats.ties,
    })
    .from(teams)
    .leftJoin(teamStats, and(eq(teamStats.teamId, teams.id), eq(teamStats.seasonId, seasonId)));
  return rows
    .map(({ teamId, city, name, abbreviation, wins, losses, ties }) => ({
      teamId,
      name: `${city} ${name}`,
      shortName: name,
      abbreviation,
      record: `${wins ?? 0}-${losses ?? 0}${(ties ?? 0) > 0 ? `-${ties}` : ''}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function teamsInLiveGame(
  db: Database,
  seasonId: string,
  teamIds: string[]
): Promise<boolean> {
  const rows = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.status, 'in_progress'),
        or(inArray(games.homeTeamId, teamIds), inArray(games.awayTeamId, teamIds))
      )
    )
    .limit(1);
  return rows.length > 0;
}

export async function insertTrade(tx: Database, trade: NewTrade): Promise<string> {
  const id = crypto.randomUUID();
  const { players, ...row } = trade;
  await tx.insert(careerTrades).values({ id, ...row });
  if (players.length > 0) {
    await tx.insert(careerTradePlayers).values(players.map((p) => ({ tradeId: id, ...p })));
  }
  return id;
}

export async function setTradeStatus(
  tx: Database,
  ids: string[],
  status: 'accepted' | 'declined' | 'expired'
): Promise<void> {
  if (ids.length === 0) return;
  await tx
    .update(careerTrades)
    .set({ status, decidedAt: sql`now()::text` })
    .where(and(inArray(careerTrades.id, ids), eq(careerTrades.status, 'pending')));
}

export async function readPendingTrades(db: Database, careerId: string): Promise<PendingTrade[]> {
  const rows = await db
    .select({
      id: careerTrades.id,
      teamId: careerTrades.teamId,
      week: careerTrades.week,
      expiresAfterWeek: careerTrades.expiresAfterWeek,
      playerId: careerTradePlayers.playerId,
      fromTeamId: careerTradePlayers.fromTeamId,
    })
    .from(careerTrades)
    .innerJoin(careerTradePlayers, eq(careerTradePlayers.tradeId, careerTrades.id))
    .where(and(eq(careerTrades.careerId, careerId), eq(careerTrades.status, 'pending')))
    .orderBy(careerTrades.createdAt, careerTrades.id);
  const byId = new Map<string, PendingTrade>();
  for (const { playerId, fromTeamId, ...trade } of rows) {
    const entry = byId.get(trade.id) ?? { ...trade, players: [] };
    entry.players.push({ playerId, fromTeamId });
    byId.set(trade.id, entry);
  }
  return [...byId.values()];
}

export async function readTradeById(
  db: Database,
  careerId: string,
  tradeId: string
): Promise<PendingTrade | null> {
  const pending = await readPendingTrades(db, careerId);
  return pending.find((trade) => trade.id === tradeId) ?? null;
}

export async function playersTradedInWeek(
  db: Database,
  careerId: string,
  seasonId: string,
  week: number
): Promise<string[]> {
  const rows = await db
    .select({ playerId: careerTradePlayers.playerId })
    .from(careerTradePlayers)
    .innerJoin(careerTrades, eq(careerTrades.id, careerTradePlayers.tradeId))
    .where(
      and(
        eq(careerTrades.careerId, careerId),
        eq(careerTrades.seasonId, seasonId),
        eq(careerTrades.week, week),
        eq(careerTrades.status, 'accepted')
      )
    );
  return rows.map((row) => row.playerId);
}

// The contract stays; the pending renewal belonged to the old team.
export async function movePlayers(tx: Database, careerId: string, moves: TradeMove[]) {
  for (const move of moves) {
    await tx
      .update(careerPlayers)
      .set({
        teamId: move.teamId,
        status: move.squad,
        isStarter: false,
        depthChartPosition: null,
        renewalSalary: null,
        renewalYears: null,
        renewalRefusal: null,
      })
      .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, move.playerId)));
  }
}

export async function setStarters(tx: Database, careerId: string, playerIds: string[]) {
  if (playerIds.length === 0) return;
  await tx
    .update(careerPlayers)
    .set({ isStarter: true })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, playerIds)));
}
