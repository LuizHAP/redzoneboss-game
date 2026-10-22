/* eslint-disable @typescript-eslint/no-explicit-any */
import { players, teams, positions } from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq, and } from 'drizzle-orm';

import { rosterOf } from '../../repositories/roster/rosterOf';
import { rosterScopeOfSeason } from '../../repositories/roster/rosterScopeOfSeason';
import { DrizzlePlayerStatsRepository } from '../../repositories/stats/drizzlePlayerStatsRepository';

/**
 * Get user team player for each stat category
 * Only includes player if NOT already in top 10 leaders to avoid duplication
 */
export async function findTeamPlayerLeaders(
  db: Database,
  seasonId: string,
  userTeamId: string,
  leaders?: any // Pass the leaders to check for duplicates
): Promise<Record<string, unknown>> {
  // Get team info
  const teamQuery = await db.select().from(teams).where(eq(teams.id, userTeamId)).limit(1);

  const teamRow = teamQuery[0];
  if (!teamRow) return {};

  // Get player stats using repository
  const playerStatsRepo = new DrizzlePlayerStatsRepository(db);
  const allPlayerStats = await playerStatsRepo.findByTeamAndSeason(userTeamId, seasonId);

  // Get player details
  const roster = rosterOf(db, await rosterScopeOfSeason(db, seasonId));
  const playersWithStats = await Promise.all(
    allPlayerStats.map(async (stats) => {
      const player = await db.select().from(roster).where(eq(roster.id, stats.playerId)).limit(1);
      return {
        stats,
        player: player[0] ?? null,
      };
    })
  );

  // Group by position
  const playersByPosition: Record<string, { stats: any; player: any }> = {};
  for (const { stats, player } of playersWithStats) {
    if (!player) continue;
    const position = player.position;
    if (!playersByPosition[position]) {
      playersByPosition[position] = { stats, player };
    }
  }

  const result: Record<string, unknown> = {};

  // Helper function to check if player is in leaders
  const isInLeaders = (playerId: string, category: string): boolean => {
    return leaders?.[category]?.some((leader: any) => leader.playerId === playerId) ?? false;
  };

  // Helper function to calculate rank
  const calculateRank = async (
    playerId: string,
    position: string,
    statType: string
  ): Promise<number> => {
    try {
      const allLeaders = await playerStatsRepo.findLeaders(seasonId, statType, 1000);
      const allPositionPlayers = await db
        .select()
        .from(players)
        .where(eq(players.position, position as (typeof positions)[number]));

      const positionPlayerIds = new Set(allPositionPlayers.map((p) => p.id));
      const filteredLeaders = allLeaders.filter((stat) => positionPlayerIds.has(stat.playerId));

      return filteredLeaders.findIndex((stat) => stat.playerId === playerId) + 1;
    } catch {
      return -1;
    }
  };

  // QB - Passing
  try {
    const qb = playersByPosition['QB'];
    if (qb && !isInLeaders(qb.player.id, 'passingYards')) {
      const playerName = `${qb.player.firstName} ${qb.player.lastName}`;
      console.log(`Found QB stats: ${playerName}`);

      const qbRank = await calculateRank(qb.player.id, 'QB', 'passingYards');

      result.passingYards = {
        playerId: qb.player.id,
        playerName: playerName,
        position: qb.player.position,
        teamId: qb.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: qb.stats.gamesPlayed,
        passingYards: qb.stats.passingYards,
        passingTouchdowns: qb.stats.passingTouchdowns,
        rushingYards: qb.stats.rushingYards,
        rushingTouchdowns: qb.stats.rushingTouchdowns,
        receivingYards: qb.stats.receivingYards,
        receivingTouchdowns: qb.stats.receivingTouchdowns,
        fieldGoalsMade: qb.stats.fieldGoalsMade,
        fieldGoalsAttempted: qb.stats.fieldGoalsAttempted,
        extraPointsMade: (qb.stats as any).extraPointsMade,
        extraPointsAttempted: (qb.stats as any).extraPointsAttempted,
        rank: qbRank,
      };
      result.passingTouchdowns = result.passingYards;
    }
  } catch (error) {
    console.log('Error fetching QB stats:', error);
  }

  // RB - Rushing
  try {
    const rb = playersByPosition['RB'];
    if (rb && !isInLeaders(rb.player.id, 'rushingYards')) {
      const playerName = `${rb.player.firstName} ${rb.player.lastName}`;
      console.log(`Found RB stats: ${playerName}`);

      const rbRank = await calculateRank(rb.player.id, 'RB', 'rushingYards');

      result.rushingYards = {
        playerId: rb.player.id,
        playerName: playerName,
        position: rb.player.position,
        teamId: rb.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: rb.stats.gamesPlayed,
        passingYards: rb.stats.passingYards ?? 0,
        passingTouchdowns: rb.stats.passingTouchdowns ?? 0,
        interceptions: rb.stats.interceptions ?? 0,
        completions: rb.stats.completions ?? 0,
        attempts: rb.stats.attempts ?? 0,
        rushingYards: rb.stats.rushingYards ?? 0,
        rushingTouchdowns: rb.stats.rushingTouchdowns ?? 0,
        carries: rb.stats.carries ?? 0,
        receivingYards: rb.stats.receivingYards ?? 0,
        receivingTouchdowns: rb.stats.receivingTouchdowns ?? 0,
        receptions: rb.stats.receptions ?? 0,
        targets: rb.stats.targets ?? 0,
        tackles: 0,
        sacks: 0,
        forcedFumbles: 0,
        defensiveInterceptions: 0,
        fieldGoalsMade: rb.stats.fieldGoalsMade ?? 0,
        fieldGoalsAttempted: rb.stats.fieldGoalsAttempted ?? 0,
        extraPointsMade: (rb.stats as any).extraPointsMade ?? 0,
        extraPointsAttempted: (rb.stats as any).extraPointsAttempted ?? 0,
        rank: rbRank,
      };
      result.rushingTouchdowns = result.rushingYards;
    }
  } catch (error) {
    console.log('Error fetching RB stats:', error);
  }

  // WR - Receiving
  try {
    const wr = playersByPosition['WR'];
    if (wr && !isInLeaders(wr.player.id, 'receivingYards')) {
      const playerName = `${wr.player.firstName} ${wr.player.lastName}`;
      console.log(`Found WR stats: ${playerName}`);

      const wrRank = await calculateRank(wr.player.id, 'WR', 'receivingYards');

      result.receivingYards = {
        playerId: wr.player.id,
        playerName: playerName,
        position: wr.player.position,
        teamId: wr.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        gamesPlayed: wr.stats.gamesPlayed,
        receptions: wr.stats.receptions,
        receivingYards: wr.stats.receivingYards,
        receivingTouchdowns: wr.stats.receivingTouchdowns,
        targets: wr.stats.targets,
        rank: wrRank,
      };
      result.receivingTouchdowns = result.receivingYards;
    }
  } catch (error) {
    console.log('Error fetching WR stats:', error);
  }

  // K - Field Goals
  try {
    const kicker = playersByPosition['K'];
    if (kicker && !isInLeaders(kicker.player.id, 'fieldGoalsMade')) {
      const playerName = `${kicker.player.firstName} ${kicker.player.lastName}`;
      console.log(`Found Kicker stats: ${playerName}`);

      const kickerRank = await calculateRank(kicker.player.id, 'K', 'fieldGoalsMade');

      result.fieldGoalsMade = {
        playerId: kicker.player.id,
        playerName: playerName,
        position: kicker.player.position,
        teamId: kicker.player.teamId,
        teamName: teamRow.name,
        teamCity: teamRow.city,
        teamAbbreviation: teamRow.abbreviation,
        teamPrimaryColor: teamRow.primaryColor,
        teamSecondaryColor: teamRow.secondaryColor,
        seasonId: kicker.stats.seasonId,
        gamesPlayed: kicker.stats.gamesPlayed,
        passingYards: kicker.stats.passingYards ?? 0,
        passingTouchdowns: kicker.stats.passingTouchdowns ?? 0,
        interceptions: kicker.stats.interceptions ?? 0,
        completions: kicker.stats.completions ?? 0,
        attempts: kicker.stats.attempts ?? 0,
        rushingYards: kicker.stats.rushingYards ?? 0,
        rushingTouchdowns: kicker.stats.rushingTouchdowns ?? 0,
        carries: kicker.stats.carries ?? 0,
        receivingYards: kicker.stats.receivingYards ?? 0,
        receivingTouchdowns: kicker.stats.receivingTouchdowns ?? 0,
        receptions: kicker.stats.receptions ?? 0,
        targets: kicker.stats.targets ?? 0,
        fieldGoalsMade: kicker.stats.fieldGoalsMade ?? 0,
        fieldGoalsAttempted: kicker.stats.fieldGoalsAttempted ?? 0,
        extraPointsMade: (kicker.stats as any).extraPointsMade ?? 0,
        extraPointsAttempted: (kicker.stats as any).extraPointsAttempted ?? 0,
        rank: kickerRank,
      };
    } else if (!kicker) {
      // No stats found - return placeholder with 0 stats
      const kickerPlayer = await db
        .select()
        .from(players)
        .where(and(eq(players.teamId, userTeamId), eq(players.position, 'K')))
        .limit(1);

      if (kickerPlayer.length > 0) {
        const kicker = kickerPlayer[0]!;
        console.log(
          `No Kicker stats found, using placeholder: ${kicker.firstName} ${kicker.lastName}`
        );

        result.fieldGoalsMade = {
          playerId: kicker.id,
          playerName: `${kicker.firstName} ${kicker.lastName}`,
          position: kicker.position,
          teamId: userTeamId,
          teamName: teamRow.name,
          teamCity: teamRow.city,
          teamAbbreviation: teamRow.abbreviation,
          teamPrimaryColor: teamRow.primaryColor,
          teamSecondaryColor: teamRow.secondaryColor,
          seasonId: seasonId,
          gamesPlayed: 0,
          passingYards: 0,
          passingTouchdowns: 0,
          interceptions: 0,
          completions: 0,
          attempts: 0,
          rushingYards: 0,
          rushingTouchdowns: 0,
          carries: 0,
          receivingYards: 0,
          receivingTouchdowns: 0,
          receptions: 0,
          targets: 0,
          fieldGoalsMade: 0,
          fieldGoalsAttempted: 0,
          extraPointsMade: 0,
          extraPointsAttempted: 0,
          rank: -1, // No rank since no stats
        };
      }
    }
  } catch (error) {
    console.log('Error fetching Kicker stats:', error);
  }

  return result;
}
