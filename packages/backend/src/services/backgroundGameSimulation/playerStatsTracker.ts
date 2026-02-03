import { eq } from 'drizzle-orm';

import { playerStatsTrackerService } from '../playerStatsTracker';
import type { BackgroundGameWorker, PlayResult } from './types';

import { getDatabase } from '@/db/connection';
import { players } from '@/db/schema';

export async function loadTeamPlayers(teamId: string): Promise<{
  qb?: string;
  rbs: string[];
  wrs: string[];
}> {
  try {
    const db = getDatabase();
    if (!db) return { rbs: [], wrs: [] };

    const teamPlayers = await db.select().from(players).where(eq(players.teamId, teamId));

    const qb = teamPlayers.find((p) => p.position === 'QB')?.id;
    const rbs = teamPlayers
      .filter((p) => p.position === 'RB')
      .map((p) => p.id)
      .slice(0, 3);
    const wrs = teamPlayers
      .filter((p) => p.position === 'WR')
      .map((p) => p.id)
      .slice(0, 5);

    return { ...(qb !== undefined ? { qb } : {}), rbs, wrs };
  } catch (error) {
    console.error(`[BackgroundSim] Error loading players for team ${teamId}:`, error);
    return { rbs: [], wrs: [] };
  }
}

export async function trackPlayerStats(
  worker: BackgroundGameWorker,
  _playType: string,
  playResult: PlayResult
): Promise<void> {
  if (!playResult.playerId) return;

  const db = getDatabase();
  if (!db) return;

  const playerId = playResult.playerId;

  if (worker.playersWithStats.has(playerId)) return;

  const isQB = playerId === worker.homeQB || playerId === worker.awayQB;
  const isRB = worker.homeRBs?.includes(playerId) || worker.awayRBs?.includes(playerId);
  const isWR = worker.homeWRs?.includes(playerId) || worker.awayWRs?.includes(playerId);

  if (!isQB && !isRB && !isWR) return;

  try {
    await playerStatsTrackerService.incrementGamesPlayed(playerId, worker.seasonId);
    worker.playersWithStats.add(playerId);
  } catch (error) {
    console.error(`[BackgroundSim] Error initializing stats for player ${playerId}:`, error);
  }
}
