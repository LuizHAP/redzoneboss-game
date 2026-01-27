/**
 * Background Game Simulation Service
 *
 * Manages parallel simulation of all non-user games in a week.
 * Games progress play-by-play at a slower pace than real-time.
 */

import { eq, and, or } from 'drizzle-orm';
import { getDatabase } from '@/db/connection';
import { games, teamStats, teams, plays, players, teamGameStats } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import { playerStatsTrackerService } from './playerStatsTracker';

interface PlayResult {
  yards: number;
  result: string;
  points: number;
  playerId?: string;
  description: string;
  timeElapsed: number;
}

interface BackgroundGameWorker {
  gameId: string;
  intervalId: NodeJS.Timeout;
  homeTeamId: string;
  awayTeamId: string;
  seasonId: string;
  week: number;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  down: number;
  distance: number;
  yardLine: number;
  possession: 'home' | 'away';
  isCompleted: boolean;
  playCount: number;
  lastUpdate: Date;
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
  lastScoringTimestamp?: Date;
  homeQB?: string;
  awayQB?: string;
  homeRBs?: string[];
  awayRBs?: string[];
  homeWRs?: string[];
  awayWRs?: string[];
  playersWithStats: Set<string>;
  // Team game stats tracking
  homeStats: {
    totalYards: number;
    passingYards: number;
    rushingYards: number;
    fieldGoalsMade: number;
    fieldGoalsAttempted: number;
    turnovers: number;
    firstDowns: number;
    thirdDownConversions: number;
    thirdDownAttempts: number;
    penalties: number;
    penaltyYards: number;
    timeOfPossessionSeconds: number;
  };
  awayStats: {
    totalYards: number;
    passingYards: number;
    rushingYards: number;
    fieldGoalsMade: number;
    fieldGoalsAttempted: number;
    turnovers: number;
    firstDowns: number;
    thirdDownConversions: number;
    thirdDownAttempts: number;
    penalties: number;
    penaltyYards: number;
    timeOfPossessionSeconds: number;
  };
}

interface BackgroundGameStatus {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
}

export type SimulationSpeed = 'very_fast' | 'fast' | 'normal' | 'slow';

/**
 * Background Game Simulation Service
 * Singleton service that manages all background game workers
 */
class BackgroundGameSimulationService {
  private workers: Map<string, BackgroundGameWorker> = new Map();
  private weekSimulations: Map<number, Set<string>> = new Map();

  /**
   * Start simulating all games in a week except the user's game
   * Games progress slower than real-time (e.g., 1 play every 2-3 seconds)
   */
  async startWeekSimulation(
    week: number,
    seasonId: string,
    excludeGameId: string,
    simulationSpeed: SimulationSpeed = 'normal'
  ): Promise<void> {
    console.log(`[BackgroundSim] Starting week ${week} simulation (excluding game ${excludeGameId})`);

    const db = getDatabase();
    if (!db) {
      throw new Error('Database not initialized');
    }

    // Get all scheduled games for this week (excluding user's game)
    const weekGames = await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, seasonId),
          eq(games.week, week),
          eq(games.status, 'scheduled')
        )
      );

    const gamesToSimulate = weekGames.filter(g => g.id !== excludeGameId);

    if (gamesToSimulate.length === 0) {
      console.log(`[BackgroundSim] No games to simulate for week ${week} (all ${weekGames.length} games are either completed or excluded)`);
      return;
    }

    console.log(`[BackgroundSim] Found ${gamesToSimulate.length} games to simulate out of ${weekGames.length} total games`);
    console.log(`[BackgroundSim] User's game (excluded): ${excludeGameId}`);

    // Initialize week tracking
    if (!this.weekSimulations.has(week)) {
      this.weekSimulations.set(week, new Set());
    }

    // Start a worker for each game in parallel for faster initialization
    const startPromises = gamesToSimulate.map(async (game) => {
      try {
        await this.startGameSimulation(game.id, game.homeTeamId, game.awayTeamId, game.seasonId, week, simulationSpeed);
        this.weekSimulations.get(week)?.add(game.id);
      } catch (error) {
        console.error(`[BackgroundSim] Failed to start simulation for game ${game.id}:`, error);
      }
    });

    await Promise.all(startPromises);
  }

  /**
   * Start simulation for a single game
   */
  private async startGameSimulation(
    gameId: string,
    homeTeamId: string,
    awayTeamId: string,
    seasonId: string,
    week: number,
    simulationSpeed: SimulationSpeed
  ): Promise<void> {
    // Check if already running
    if (this.workers.has(gameId)) {
      console.log(`[BackgroundSim] Game ${gameId} already simulating`);
      return;
    }

    console.log(`[BackgroundSim] Starting simulation for game ${gameId}`);

    try {
      // Determine play interval based on speed
      const playInterval = this.getPlayInterval(simulationSpeed);

      // Update game status to in_progress
      const db = getDatabase();
      if (db) {
        await db
          .update(games)
          .set({
            status: 'in_progress',
            quarter: 1,
            timeRemaining: '15:00',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(games.id, gameId));
      }

      // Load key players for both teams
      const [homePlayers, awayPlayers] = await Promise.all([
        this.loadTeamPlayers(homeTeamId),
        this.loadTeamPlayers(awayTeamId),
      ]);

      // Create worker with initial game state
      // Home team starts at their own 20 yard line (yardLine = 20)
      // Away team will have possession first or second, but yardLine tracks position from home end zone
      const worker: BackgroundGameWorker = {
        gameId,
        intervalId: null as unknown as NodeJS.Timeout,
        homeTeamId,
        awayTeamId,
        seasonId,
        week,
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        timeRemaining: 900,
        down: 1,
        distance: 10,
        yardLine: 20, // Home team starts at their own 20
        possession: Math.random() < 0.5 ? 'home' : 'away',
        isCompleted: false,
        playCount: 0,
        lastUpdate: new Date(),
        homeQB: homePlayers.qb,
        awayQB: awayPlayers.qb,
        homeRBs: homePlayers.rbs,
        awayRBs: awayPlayers.rbs,
        homeWRs: homePlayers.wrs,
        awayWRs: awayPlayers.wrs,
        playersWithStats: new Set<string>(),
        homeStats: {
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          fieldGoalsMade: 0,
          fieldGoalsAttempted: 0,
          turnovers: 0,
          firstDowns: 0,
          thirdDownConversions: 0,
          thirdDownAttempts: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
        },
        awayStats: {
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          fieldGoalsMade: 0,
          fieldGoalsAttempted: 0,
          turnovers: 0,
          firstDowns: 0,
          thirdDownConversions: 0,
          thirdDownAttempts: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
        },
      };

      // If away team has first possession, they start at home's 20 (yardLine = 80 from home perspective)
      if (worker.possession === 'away') {
        worker.yardLine = 80;
      }

      // Start interval for play execution
      const intervalId = setInterval(async () => {
        await this.executeBackgroundPlay(gameId);
      }, playInterval);

      worker.intervalId = intervalId;
      this.workers.set(gameId, worker);

      // Calculate estimated completion time
      const estimatedPlays = 103; // 3600s / 35s avg per play
      const estimatedSeconds = Math.round((estimatedPlays * playInterval) / 1000);
      const estimatedMinutes = (estimatedSeconds / 60).toFixed(1);
      const homeTeamAbbr = await this.getTeamAbbreviation(homeTeamId);
      const awayTeamAbbr = await this.getTeamAbbreviation(awayTeamId);
      console.log(`[BackgroundSim] Worker started: ${awayTeamAbbr} @ ${homeTeamAbbr} (${playInterval}ms/play, est: ${estimatedMinutes}min)`);
    } catch (error) {
      console.error(`[BackgroundSim] Error starting game ${gameId}:`, error);
      throw error;
    }
  }

  /**
   * Get team abbreviation for logging
   */
  private async getTeamAbbreviation(teamId: string): Promise<string> {
    try {
      const db = getDatabase();
      if (!db) return teamId.substring(5, 8).toUpperCase();

      const result = await db
        .select({ abbreviation: teams.abbreviation })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1);

      return result[0]?.abbreviation || teamId.substring(5, 8).toUpperCase();
    } catch {
      return teamId.substring(5, 8).toUpperCase();
    }
  }

  /**
   * Load key players for a team (QB, RBs, WRs) for stat tracking
   */
  private async loadTeamPlayers(teamId: string): Promise<{
    qb?: string;
    rbs: string[];
    wrs: string[];
  }> {
    try {
      const db = getDatabase();
      if (!db) return { rbs: [], wrs: [] };

      const teamPlayers = await db
        .select()
        .from(players)
        .where(eq(players.teamId, teamId));

      const qb = teamPlayers.find(p => p.position === 'QB')?.id;
      const rbs = teamPlayers.filter(p => p.position === 'RB').map(p => p.id).slice(0, 3);
      const wrs = teamPlayers.filter(p => p.position === 'WR').map(p => p.id).slice(0, 5);

      return { qb, rbs, wrs };
    } catch (error) {
      console.error(`[BackgroundSim] Error loading players for team ${teamId}:`, error);
      return { rbs: [], wrs: [] };
    }
  }

  /**
   * Track player statistics for a play
   */
  private async trackPlayerStats(
    worker: BackgroundGameWorker,
    playType: string,
    playResult: PlayResult
  ): Promise<void> {
    try {
      const isHome = worker.possession === 'home';
      const qb = isHome ? worker.homeQB : worker.awayQB;
      const rbs = isHome ? worker.homeRBs : worker.awayRBs;
      const wrs = isHome ? worker.homeWRs : worker.awayWRs;

      // Passing plays
      if (playType === 'pass' && qb) {
        const updates: Record<string, number> = { attempts: 1 };

        if (playResult.result === 'complete' || playResult.result === 'touchdown') {
          updates.completions = 1;
          updates.passingYards = playResult.yards;

          // Track receiver stats
          if (wrs && wrs.length > 0) {
            const receiverId = wrs[Math.floor(Math.random() * wrs.length)];
            const receiverUpdates: Record<string, number> = {
              receptions: 1,
              receivingYards: playResult.yards,
              targets: 1,
            };
            if (playResult.result === 'touchdown') {
              receiverUpdates.receivingTouchdowns = 1;
              updates.passingTouchdowns = 1;
            }
            await playerStatsTrackerService.batchUpdateStats(receiverId, worker.seasonId, receiverUpdates);
            worker.playersWithStats.add(receiverId);
          }
        } else if (playResult.result === 'incomplete') {
          // Track incomplete target to a receiver
          if (wrs && wrs.length > 0) {
            const receiverId = wrs[Math.floor(Math.random() * wrs.length)];
            await playerStatsTrackerService.batchUpdateStats(receiverId, worker.seasonId, { targets: 1 });
            worker.playersWithStats.add(receiverId);
          }
        } else if (playResult.result === 'interception') {
          updates.interceptions = 1;
        } else if (playResult.result === 'sack') {
          updates.passingYards = playResult.yards; // Negative yards
        }

        await playerStatsTrackerService.batchUpdateStats(qb, worker.seasonId, updates);
        worker.playersWithStats.add(qb);
      }

      // Rushing plays
      if (playType === 'run' && rbs && rbs.length > 0) {
        const runnerId = rbs[Math.floor(Math.random() * rbs.length)];
        const updates: Record<string, number> = {
          carries: 1,
          rushingYards: playResult.yards,
        };
        if (playResult.result === 'touchdown') {
          updates.rushingTouchdowns = 1;
        }
        await playerStatsTrackerService.batchUpdateStats(runnerId, worker.seasonId, updates);
        worker.playersWithStats.add(runnerId);
      }

      // Field goals - track to a kicker (use QB as placeholder for now)
      if (playType === 'field_goal' && qb) {
        const updates: Record<string, number> = {
          fieldGoalsAttempted: 1,
        };
        if (playResult.result === 'field_goal') {
          updates.fieldGoalsMade = 1;
        }
        await playerStatsTrackerService.batchUpdateStats(qb, worker.seasonId, updates);
        worker.playersWithStats.add(qb);
      }
    } catch (error) {
      console.error(`[BackgroundSim] Error tracking player stats for game ${worker.gameId}:`, error);
      // Don't throw - stats tracking shouldn't break game simulation
    }
  }

  /**
   * Track team game statistics for a play
   */
  private trackTeamStats(
    worker: BackgroundGameWorker,
    playType: string,
    playResult: PlayResult
  ): void {
    const isHome = worker.possession === 'home';
    const teamStats = isHome ? worker.homeStats : worker.awayStats;
    const previousDown = worker.down;
    const previousDistance = worker.distance;

    // Track time of possession
    teamStats.timeOfPossessionSeconds += playResult.timeElapsed;

    // Track yards (excluding punts, field goals, kickoffs, and touchdowns)
    if (playType === 'pass' || playType === 'run') {
      // Don't add touchdown yards here - they're already set in executePlay
      if (playResult.result === 'touchdown') {
        return;
      }

      const yards = Math.max(0, playResult.yards); // Only positive yards count toward total

      if (playType === 'pass' && (playResult.result === 'complete' || playResult.result === 'touchdown')) {
        teamStats.passingYards += yards;
        teamStats.totalYards += yards;
      } else if (playType === 'run' && playResult.result !== 'fumble') {
        teamStats.rushingYards += yards;
        teamStats.totalYards += yards;
      }
    }

    // Track field goals
    if (playType === 'field_goal') {
      teamStats.fieldGoalsAttempted += 1;
      if (playResult.result === 'field_goal') {
        teamStats.fieldGoalsMade += 1;
      }
    }

    // Track turnovers
    if (playResult.result === 'interception' || playResult.result === 'fumble') {
      teamStats.turnovers += 1;
    }

    // Track first downs (check if yards gained >= distance needed)
    if (playResult.yards >= previousDistance && !['punt', 'field_goal', 'kickoff'].includes(playType)) {
      teamStats.firstDowns += 1;
    }

    // Track 3rd down conversions
    if (previousDown === 3) {
      teamStats.thirdDownAttempts += 1;
      if (playResult.yards >= previousDistance) {
        teamStats.thirdDownConversions += 1;
      }
    }

    // Random penalty (5% chance)
    if (Math.random() < 0.05) {
      teamStats.penalties += 1;
      const penaltyYards = Math.floor(Math.random() * 3) * 5 + 5; // 5, 10, or 15 yards
      teamStats.penaltyYards += penaltyYards;
    }
  }

  /**
   * Execute a single play for a background game
   *
   * Performance calculation (normal speed):
   * - 1 play every 0.6 seconds
   * - Each play advances 28-42 seconds of game time (avg 35s)
   * - Full game: 3600 seconds / 35s per play = ~103 plays
   * - Real time: 103 plays × 0.6s = 62 seconds = 1 minute
   */
  private async executeBackgroundPlay(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) {
      console.warn(`[BackgroundSim] Worker not found for game ${gameId}`);
      return;
    }

    if (worker.isCompleted) {
      return;
    }

    const db = getDatabase();
    if (!db) return;

    try {
      // Check if game is over (4th quarter, time expired)
      if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
        await this.completeGame(gameId);
        return;
      }

      // Safety valve: prevent infinite games (normal games have ~100-120 plays)
      if (worker.playCount > 200) {
        console.warn(`[BackgroundSim] Game ${gameId} exceeded max plays (${worker.playCount}), auto-completing to prevent corruption`);
        await this.completeGame(gameId);
        return;
      }

      // Format time for play description
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      // Determine play type based on down and distance
      const playType = this.determinePlayType(worker.down, worker.distance);
      const playResult = this.executePlay(playType, worker);

      // Track team game stats
      this.trackTeamStats(worker, playType, playResult);

      // Track player stats
      await this.trackPlayerStats(worker, playType, playResult);

      // Save play to database
      const isScoring = playResult.points > 0;
      const isTurnover = playResult.result === 'turnover' || playResult.result === 'interception' || playResult.result === 'fumble';

      await db.insert(plays).values({
        id: uuidv4(),
        gameId: worker.gameId,
        quarter: worker.quarter,
        time: timeStr,
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        playType: playType as 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff' | 'extra_point' | 'two_point_conversion' | 'kneel' | 'spike',
        result: playResult.result,
        yardsGained: playResult.yards,
        playerId: playResult.playerId || null,
        description: playResult.description,
        teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
        isScoring,
      });

      // Update possession and downs
      if (isTurnover) {
        // Turnover - flip possession
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      } else if (playResult.result === 'touchdown') {
        // Touchdown - don't advance yardLine since it's already set in executePlay
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      } else if (playResult.yards >= worker.distance) {
        // First down
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      } else {
        // Didn't get first down
        worker.down++;
        worker.distance -= playResult.yards;
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }

      // Handle touchdown points (6 points) + extra point (1 point, ~94% success rate in NFL)
      if (playResult.result === 'touchdown' && playResult.points > 0) {
        if (worker.possession === 'home') {
          worker.homeScore += playResult.points;
        } else {
          worker.awayScore += playResult.points;
        }

        // Attempt extra point (~94% success rate)
        const xpSuccess = Math.random() < 0.94;
        if (xpSuccess) {
          if (worker.possession === 'home') {
            worker.homeScore += 1;
          } else {
            worker.awayScore += 1;
          }
        }

        // Save extra point play to database
        const minutes = Math.floor(worker.timeRemaining / 60);
        const seconds = worker.timeRemaining % 60;
        const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        const teamAbbr = worker.possession === 'home' ? 'Home' : 'Away';
        const xpDescription = xpSuccess
          ? `${teamAbbr} extra point is GOOD!`
          : `${teamAbbr} extra point is NO GOOD!`;

        await db.insert(plays).values({
          id: uuidv4(),
          gameId: worker.gameId,
          quarter: worker.quarter,
          time: timeStr,
          down: 0,
          distance: 0,
          yardLine: 98,
          playType: 'extra_point',
          result: xpSuccess ? 'extra_point_good' : 'extra_point_missed',
          yardsGained: 0,
          playerId: null,
          description: xpDescription,
          teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
          isScoring: xpSuccess ? 1 : 0,
        });

        worker.lastScoringTeam = worker.possession;
      }

      // Handle safety (2 points for other team)
      if (playResult.result === 'safety') {
        if (worker.possession === 'home') {
          worker.awayScore += 2;
        } else {
          worker.homeScore += 2;
        }
        worker.lastScoringTeam = worker.possession === 'home' ? 'away' : 'home';
      }

      // Check if yardLine reached 100 (touchdown) - reset for next possession
      if (worker.yardLine >= 100 && playResult.result === 'touchdown') {
        // Reset for next possession (kickoff)
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      }

      // Check for turnover on downs
      if (worker.down > 4) {
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      }

      // Punt or field goal on 4th down
      if (worker.down === 4 && !isTurnover && worker.yardLine < 50) {
        if (Math.random() < 0.3) {
          // Punt
          worker.possession = worker.possession === 'home' ? 'away' : 'home';
          worker.down = 1;
          worker.distance = 10;
          worker.yardLine = 20;
        }
      }

      // Handle end of quarter
      if (worker.timeRemaining <= 0 && worker.quarter < 4) {
        worker.quarter++;
        worker.timeRemaining = 900;
        // Flip possession at end of quarter
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      }

      // Check if game is over after play execution (4th quarter, time expired)
      if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
        await this.completeGame(gameId);
        return;
      }

      worker.playCount++;
      worker.lastUpdate = new Date();

      // Update database
      await this.updateGameInDatabase(gameId);
    } catch (error) {
      console.error(`[BackgroundSim] Error executing play for game ${gameId}:`, error);
    }
  }

  private determinePlayType(down: number, distance: number): string {
    const roll = Math.random();

    if (distance > 8 && down <= 2) {
      // Heavy run on early downs
      if (roll < 0.6) return 'run';
      return 'pass';
    }

    if (down === 4) {
      // Go for it on 4th & short (less than 3 yards)
      if (distance < 3) {
        if (roll < 0.7) return 'pass';
        return 'run';
      }
      // Punt or field goal based on field position
      if (distance > 55) {
        return 'punt';
      }
      // Field goal only from reasonable distance (less than 45 yards to endzone)
      // This means if we're at our own 30 (yardLine 30), distance to go is 10, total is 40
      // So if distance to first down + (100 - current position) < 45, consider FG
      if (distance < 40) {
        return 'field_goal';
      }
      return 'punt';
    }

    // Standard play calling
    if (roll < 0.45) return 'run';
    return 'pass';
  }

  private executePlay(playType: string, worker: BackgroundGameWorker): PlayResult {
    const roll = Math.random();
    let yards = 0;
    let result = '';
    let points = 0;
    let playerId: string | undefined;
    let description = '';

    const teamAbbr = worker.possession === 'home' ? 'Home' : 'Away';
    const defenseAbbr = worker.possession === 'home' ? 'Away' : 'Home';
    const isHome = worker.possession === 'home';
    const qb = isHome ? worker.homeQB : worker.awayQB;
    const rbs = isHome ? worker.homeRBs : worker.awayRBs;
    const wrs = isHome ? worker.homeWRs : worker.awayWRs;

    switch (playType) {
      case 'run': {
        if (roll < 0.015) {
          result = 'fumble';
          description = `${defenseAbbr} team recovers fumble!`;
        } else if (roll < 0.07) {
          yards = -(Math.floor(Math.random() * 3) + 1);
          result = 'run';
          description = `${teamAbbr} runner tackled for ${Math.abs(yards)} yard loss.`;
        } else if (roll < 0.94) {
          yards = Math.floor(Math.random() * 9) + 2;
          result = 'run';
          playerId = rbs && rbs.length > 0 ? rbs[Math.floor(Math.random() * rbs.length)] : undefined;
          description = `${teamAbbr} runs for ${yards} yards.`;

          const tdRoll = Math.random();
          if (worker.yardLine + yards >= 100 && tdRoll > 0.90 && rbs && rbs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = rbs[Math.floor(Math.random() * rbs.length)];
            description = `${teamAbbr} breaks through for a ${yards} yard TOUCHDOWN!`;
          } else if (worker.yardLine + yards >= 100 && tdRoll > 0.90 && qb) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = qb;
            description = `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
          }
        } else {
          yards = Math.floor(Math.random() * 15) + 11;
          result = 'run';
          playerId = rbs && rbs.length > 0 ? rbs[Math.floor(Math.random() * rbs.length)] : undefined;
          description = `${teamAbbr} breaks free for a ${yards} yard run!`;

          const tdRoll = Math.random();
          if (worker.yardLine + yards >= 100 && tdRoll > 0.90 && rbs && rbs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = rbs[Math.floor(Math.random() * rbs.length)];
            description = `${teamAbbr} breaks free for a ${yards} yard TOUCHDOWN!`;
          } else if (worker.yardLine + yards >= 100 && tdRoll > 0.90 && qb) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = qb;
            description = `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
          }
        }
        break;
      }

      case 'pass': {
        const passRoll = Math.random();
        if (passRoll < 0.025) {
          result = 'interception';
          description = `${defenseAbbr} intercepts the pass!`;
        } else if (passRoll < 0.38) {
          yards = 0;
          result = 'incomplete';
          description = `${teamAbbr} pass is incomplete.`;
        } else if (passRoll < 0.41) {
          yards = -(Math.floor(Math.random() * 6) + 2);
          result = 'sack';
          playerId = qb || undefined;
          description = `${teamAbbr} quarterback sacked for ${Math.abs(yards)} yards!`;
        } else if (passRoll < 0.89) {
          yards = Math.floor(Math.random() * 11) + 5;
          result = 'complete';
          playerId = qb || undefined;
          description = `${teamAbbr} pass complete for ${yards} yards.`;

          const tdRoll = Math.random();
          if (worker.yardLine + yards >= 100 && tdRoll > 0.88 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = wrs[Math.floor(Math.random() * wrs.length)];
            description = `${teamAbbr} finds ${playerId} in the endzone for a ${yards} yard TOUCHDOWN!`;
          }
        } else if (passRoll < 0.97) {
          yards = Math.floor(Math.random() * 13) + 16;
          result = 'complete';
          playerId = qb || undefined;
          description = `${teamAbbr} connects for ${yards} yards.`;

          const tdRoll = Math.random();
          if (worker.yardLine + yards >= 100 && tdRoll > 0.88 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = wrs[Math.floor(Math.random() * wrs.length)];
            description = `${teamAbbr} finds ${playerId} in the endzone for a ${yards} yard TOUCHDOWN!`;
          }
        } else {
          yards = Math.floor(Math.random() * 17) + 29;
          result = 'complete';
          playerId = qb || undefined;
          description = `${teamAbbr} connects deep for ${yards} yards!`;

          const tdRoll = Math.random();
          if (worker.yardLine + yards >= 100 && tdRoll > 0.88 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = wrs[Math.floor(Math.random() * wrs.length)];
            description = `${teamAbbr} finds ${playerId} in the endzone for a ${yards} yard TOUCHDOWN!`;
          }
        }
        break;
      }

      case 'punt': {
        result = 'punt';
        const puntDistance = Math.floor(Math.random() * 15) + 35;
        const returnYards = Math.floor(Math.random() * 20) + 5; // 5-25 yard return
        const netYards = puntDistance - returnYards;
        // Calculate new yard line from current position
        const newYardLine = worker.yardLine + netYards;
        yards = Math.max(1, Math.min(99, newYardLine)) - worker.yardLine; // Clamp to 1-99
        description = `${teamAbbr} punts ${puntDistance} yards, ${defenseAbbr} returns for ${returnYards} yards.`;
        break;
      }

      case 'field_goal': {
        // Success rate based on distance (NFL: ~95% from <40yds, ~80% from 40-49, ~50% from 50+)
        const yardDistance = 100 - worker.yardLine;
        const fgDistance = yardDistance + 17; // Add 17 yards for snap + hold
        let fgSuccessRate = 0.95;
        if (fgDistance >= 50) fgSuccessRate = 0.5;
        else if (fgDistance >= 40) fgSuccessRate = 0.8;
        else if (fgDistance >= 35) fgSuccessRate = 0.9;

        if (roll < fgSuccessRate) {
          result = 'field_goal';
          points = 3;
          description = `${teamAbbr} field goal is GOOD from ${fgDistance} yards!`;
        } else {
          result = 'missed';
          description = `${teamAbbr} field goal from ${fgDistance} yards is NO GOOD - wide left.`;
        }
        // For field goals, possession always changes, no yard advancement
        yards = 0;
        break;
      }

      default:
        result = 'run';
        yards = Math.floor(Math.random() * 5) + 1;
        description = `${teamAbbr} runs for ${yards} yards.`;
    }

      // Advance time - clamp to 0 to prevent negative time
      const timeToAdvance = Math.floor(Math.random() * 20) + 15;
      worker.timeRemaining = Math.max(0, worker.timeRemaining - timeToAdvance);

    // Note: yardLine is advanced by the caller (executeBackgroundPlay)
    // to ensure it's only updated once per play

    return { yards, result, points, playerId, description, timeElapsed: timeToAdvance };
  }

  /**
   * Update game state in database
   */
  private async updateGameInDatabase(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) return;

    const db = getDatabase();
    if (!db) return;

    // Format time remaining as MM:SS
    const minutes = Math.floor(worker.timeRemaining / 60);
    const seconds = worker.timeRemaining % 60;
    const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    try {
      await db
        .update(games)
        .set({
          homeScore: worker.homeScore,
          awayScore: worker.awayScore,
          quarter: worker.quarter,
          timeRemaining,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, gameId));
    } catch (error) {
      console.error(`[BackgroundSim] Error updating game ${gameId}:`, error);
    }
  }

  /**
   * Complete a game and cleanup worker
   */
  private async completeGame(gameId: string): Promise<void> {
    const worker = this.workers.get(gameId);
    if (!worker) return;

    console.log(`[BackgroundSim] Completing game ${gameId}`);

    worker.isCompleted = true;

    const db = getDatabase();
    if (!db) {
      this.stopGameSimulation(gameId);
      return;
    }

    // Ensure minimum scoring - add field goals if needed to avoid 0-0 games
    let { homeScore, awayScore } = worker;
    if (homeScore === 0 && awayScore === 0) {
      // Both teams score at least a field goal
      homeScore = 3;
      awayScore = 3;
    } else if (homeScore === 0) {
      // Home team scores at least a field goal
      homeScore = 3;
    } else if (awayScore === 0) {
      // Away team scores at least a field goal
      awayScore = 3;
    }

    const { homeTeamId, awayTeamId, seasonId } = worker;

    try {
      // Update game to completed
      await db
        .update(games)
        .set({
          status: 'completed',
          homeScore,
          awayScore,
          quarter: 4,
          timeRemaining: '00:00',
          updatedAt: new Date().toISOString(),
        })
        .where(eq(games.id, gameId));

      // Save team game stats
      const formatSeconds = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
      };

      await db.insert(teamGameStats).values([
        {
          id: uuidv4(),
          gameId: worker.gameId,
          teamId: worker.homeTeamId,
          totalYards: worker.homeStats.totalYards,
          passingYards: worker.homeStats.passingYards,
          rushingYards: worker.homeStats.rushingYards,
          passingTouchdowns: 0,
          rushingTouchdowns: 0,
          receivingTouchdowns: 0,
          fieldGoalsMade: worker.homeStats.fieldGoalsMade,
          fieldGoalsAttempted: worker.homeStats.fieldGoalsAttempted,
          turnovers: worker.homeStats.turnovers,
          timeOfPossession: formatSeconds(worker.homeStats.timeOfPossessionSeconds),
          firstDowns: worker.homeStats.firstDowns,
          thirdDownConversions: worker.homeStats.thirdDownConversions,
          thirdDownAttempts: worker.homeStats.thirdDownAttempts,
          penalties: worker.homeStats.penalties,
          penaltyYards: worker.homeStats.penaltyYards,
        },
        {
          id: uuidv4(),
          gameId: worker.gameId,
          teamId: worker.awayTeamId,
          totalYards: worker.awayStats.totalYards,
          passingYards: worker.awayStats.passingYards,
          rushingYards: worker.awayStats.rushingYards,
          passingTouchdowns: 0,
          rushingTouchdowns: 0,
          receivingTouchdowns: 0,
          fieldGoalsMade: worker.awayStats.fieldGoalsMade,
          fieldGoalsAttempted: worker.awayStats.fieldGoalsAttempted,
          turnovers: worker.awayStats.turnovers,
          timeOfPossession: formatSeconds(worker.awayStats.timeOfPossessionSeconds),
          firstDowns: worker.awayStats.firstDowns,
          thirdDownConversions: worker.awayStats.thirdDownConversions,
          thirdDownAttempts: worker.awayStats.thirdDownAttempts,
          penalties: worker.awayStats.penalties,
          penaltyYards: worker.awayStats.penaltyYards,
        },
      ]);

      // Update team stats
      const homeWon = homeScore > awayScore;
      const awayWon = awayScore > homeScore;
      const tie = homeScore === awayScore;

      // Home team stats
      const homeStatsResult = await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, homeTeamId), eq(teamStats.seasonId, seasonId)))
        .limit(1);

      if (homeStatsResult.length > 0) {
        const stats = homeStatsResult[0];
        console.log(`[BackgroundSim] Updating stats for ${homeTeamId}: ${stats.wins}-${stats.losses} → ${stats.wins + (homeWon ? 1 : 0)}-${stats.losses + (awayWon ? 1 : 0)}`);
        await db
          .update(teamStats)
          .set({
            wins: stats.wins + (homeWon ? 1 : 0),
            losses: stats.losses + (awayWon ? 1 : 0),
            ties: stats.ties + (tie ? 1 : 0),
            pointsFor: stats.pointsFor + homeScore,
            pointsAgainst: stats.pointsAgainst + awayScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, homeTeamId), eq(teamStats.seasonId, seasonId)));
      } else {
        console.warn(`[BackgroundSim] No stats found for home team ${homeTeamId} in season ${seasonId}`);
      }

      // Away team stats
      const awayStatsResult = await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)))
        .limit(1);

      if (awayStatsResult.length > 0) {
        const stats = awayStatsResult[0];
        console.log(`[BackgroundSim] Updating stats for ${awayTeamId}: ${stats.wins}-${stats.losses} → ${stats.wins + (awayWon ? 1 : 0)}-${stats.losses + (homeWon ? 1 : 0)}`);
        await db
          .update(teamStats)
          .set({
            wins: stats.wins + (awayWon ? 1 : 0),
            losses: stats.losses + (homeWon ? 1 : 0),
            ties: stats.ties + (tie ? 1 : 0),
            pointsFor: stats.pointsFor + awayScore,
            pointsAgainst: stats.pointsAgainst + homeScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)));
      } else {
        console.warn(`[BackgroundSim] No stats found for away team ${awayTeamId} in season ${seasonId}`);
      }

      // Increment games_played for ALL players on both teams' rosters
      const allPlayers = await db
        .select({ id: players.id })
        .from(players)
        .where(
          and(
            eq(players.status, 'active'),
            or(eq(players.teamId, homeTeamId), eq(players.teamId, awayTeamId))
          )
        );

      const gamesPlayedPromises = allPlayers.map((player) =>
        playerStatsTrackerService.incrementGamesPlayed(player.id, seasonId)
      );
      await Promise.all(gamesPlayedPromises);

      // Log completion with team names
      const homeTeamAbbr = await this.getTeamAbbreviation(homeTeamId);
      const awayTeamAbbr = await this.getTeamAbbreviation(awayTeamId);
      const winner = homeWon ? homeTeamAbbr : (awayWon ? awayTeamAbbr : 'TIE');
      console.log(`[BackgroundSim] FINAL: ${awayTeamAbbr} ${awayScore} @ ${homeTeamAbbr} ${homeScore} (Winner: ${winner}) - ${allPlayers.length} players`);
    } catch (error) {
      console.error(`[BackgroundSim] Error completing game ${gameId}:`, error);
    } finally {
      // Stop the worker
      this.stopGameSimulation(gameId);
    }
  }

  /**
   * Stop simulation for a specific game
   */
  stopGameSimulation(gameId: string): void {
    const worker = this.workers.get(gameId);
    if (!worker) {
      return;
    }

    console.log(`[BackgroundSim] Stopping worker for game ${gameId}`);

    clearInterval(worker.intervalId);
    this.workers.delete(gameId);

    // Remove from week tracking
    for (const [week, gameIds] of this.weekSimulations.entries()) {
      if (gameIds.has(gameId)) {
        gameIds.delete(gameId);
        if (gameIds.size === 0) {
          this.weekSimulations.delete(week);
        }
        break;
      }
    }
  }

  /**
   * Stop all simulations for a week
   * Completes any in-progress games before stopping
   */
  async stopWeekSimulation(week: number): Promise<void> {
    console.log(`[BackgroundSim] Stopping all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    // Complete any in-progress games first to save stats
    const completionPromises: Promise<void>[] = [];
    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker && !worker.isCompleted) {
        console.log(`[BackgroundSim] Auto-completing in-progress game ${gameId} for week ${week}`);
        completionPromises.push(this.completeGame(gameId));
      } else {
        this.stopGameSimulation(gameId);
      }
    }

    // Wait for all games to complete
    await Promise.all(completionPromises);

    this.weekSimulations.delete(week);
  }

  /**
   * Get current status of all simulating games for a week
   */
  async getSimulationStatus(week: number): Promise<BackgroundGameStatus[]> {
    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return [];
    }

    const statuses: BackgroundGameStatus[] = [];

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (!worker) continue;

      // Format time remaining as MM:SS
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeRemaining = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      statuses.push({
        gameId,
        homeTeamId: worker.homeTeamId,
        awayTeamId: worker.awayTeamId,
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining,
        status: worker.isCompleted ? 'completed' : 'in_progress',
        lastPlayDescription: worker.lastPlayDescription,
        lastScoringTeam: worker.lastScoringTeam,
      });
    }

    return statuses;
  }

  /**
    * Get play interval based on simulation speed
    * Background games run faster to finish around same time as user's game
    */
  private getPlayInterval(speed: SimulationSpeed): number {
    switch (speed) {
      case 'very_fast':
        return 100; // 10 plays per second (extremely fast for catch-up)
      case 'fast':
        return 200; // 5 plays per second (fast catch-up)
      case 'normal':
        return 600; // ~1.67 plays per second (balanced)
      case 'slow':
        return 1200; // ~0.83 plays per second (slower)
      default:
        return 600;
    }
  }

  /**
   * Pause all simulations for a week (keeps state, stops intervals)
   */
  pauseWeekSimulation(week: number): void {
    console.log(`[BackgroundSim] Pausing all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker?.intervalId) {
        clearInterval(worker.intervalId);
        worker.intervalId = null as unknown as NodeJS.Timeout;
      }
    }
  }

  /**
   * Resume all simulations for a week (restarts intervals)
   */
  resumeWeekSimulation(week: number, simulationSpeed: SimulationSpeed = 'normal'): void {
    console.log(`[BackgroundSim] Resuming all simulations for week ${week}`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      return;
    }

    const playInterval = this.getPlayInterval(simulationSpeed);

    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker && !worker.intervalId && !worker.isCompleted) {
        const intervalId = setInterval(async () => {
          await this.executeBackgroundPlay(gameId);
        }, playInterval);
        worker.intervalId = intervalId;
      }
    }
  }

  /**
   * Accelerate all simulations for a week to finish quickly
   * Useful when user's game finishes and we want background games to catch up
   */
  accelerateWeekSimulation(week: number, acceleratedSpeed: SimulationSpeed = 'fast'): void {
    console.log(`[BackgroundSim] Accelerating all simulations for week ${week} to ${acceleratedSpeed} speed`);

    const gameIds = this.weekSimulations.get(week);
    if (!gameIds) {
      console.log(`[BackgroundSim] No simulations found for week ${week}`);
      return;
    }

    const playInterval = this.getPlayInterval(acceleratedSpeed);

    let acceleratedCount = 0;
    for (const gameId of gameIds) {
      const worker = this.workers.get(gameId);
      if (worker && !worker.isCompleted) {
        // Clear existing interval
        if (worker.intervalId) {
          clearInterval(worker.intervalId);
        }

        // Start new interval with faster speed
        const intervalId = setInterval(async () => {
          await this.executeBackgroundPlay(gameId);
        }, playInterval);
        worker.intervalId = intervalId;
        acceleratedCount++;
      }
    }

    console.log(`[BackgroundSim] Accelerated ${acceleratedCount} games to ${playInterval}ms per play`);
  }

  /**
   * Stop all simulations (cleanup)
   * Completes any in-progress games before stopping
   */
  async stopAll(): Promise<void> {
    console.log('[BackgroundSim] Stopping all simulations');

    const completionPromises: Promise<void>[] = [];
    for (const gameId of this.workers.keys()) {
      const worker = this.workers.get(gameId);
      if (worker && !worker.isCompleted) {
        console.log(`[BackgroundSim] Auto-completing in-progress game ${gameId}`);
        completionPromises.push(this.completeGame(gameId));
      } else {
        this.stopGameSimulation(gameId);
      }
    }

    await Promise.all(completionPromises);

    this.workers.clear();
    this.weekSimulations.clear();
  }

  /**
   * Get active worker count
   */
  getActiveWorkerCount(): number {
    return this.workers.size;
  }
}

// Export singleton instance
export const backgroundGameSimulation = new BackgroundGameSimulationService();
