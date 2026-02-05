/**
 * Background Game Simulation Service
 *
 * Manages parallel simulation of all non-user games in a week.
 * Games progress play-by-play at a slower pace than real-time.
 */

import { eq, and, or } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { playerStatsTrackerService } from './playerStatsTracker';

import { getDatabase } from '@/db/connection';
import { games, teams, plays, players, teamGameStats, teamStats } from '@/db/schema';

interface PlayResult {
  yards: number;
  result: string;
  points: number;
  playerId?: string;
  receiverId?: string;
  description: string;
  timeElapsed: number;
}

interface PlayerWithOVR {
  id: string;
  ovr: number;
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
  homeRBs?: PlayerWithOVR[];
  awayRBs?: PlayerWithOVR[];
  homeWRs?: PlayerWithOVR[];
  awayWRs?: PlayerWithOVR[];
  playersWithStats: Set<string>;
  homeTeamAbbreviation?: string;
  awayTeamAbbreviation?: string;
  playerNames: Map<string, string>;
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
    possessions: number;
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
    possessions: number;
  };
}

interface BackgroundGameStatus {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamAbbreviation?: string;
  awayTeamAbbreviation?: string;
  homeTeamRecord?: string; // W-L-T format
  awayTeamRecord?: string; // W-L-T format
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

/**
 * Records a new possession for a team
 * Should be called when a team gains possession of the ball
 */
function recordPossession(worker: BackgroundGameWorker, teamId: string): void {
  const stats = teamId === worker.homeTeamId ? worker.homeStats : worker.awayStats;
  stats.possessions++;
  // Debug log
  console.log(
    `[Possession] ${teamId === worker.homeTeamId ? 'HOME' : 'AWAY'} now has ${stats.possessions} possessions`
  );
}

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
    console.log(
      `[BackgroundSim] Starting week ${week} simulation (excluding game ${excludeGameId})`
    );

    const db = getDatabase();
    if (!db) {
      throw new Error('Database not initialized');
    }

    // Get all scheduled games for this week (excluding user's game)
    const weekGames = await db
      .select()
      .from(games)
      .where(
        and(eq(games.seasonId, seasonId), eq(games.week, week), eq(games.status, 'scheduled'))
      );

    const gamesToSimulate = weekGames.filter((g) => g.id !== excludeGameId);

    if (gamesToSimulate.length === 0) {
      console.log(
        `[BackgroundSim] No games to simulate for week ${week} (all ${weekGames.length} games are either completed or excluded)`
      );
      return;
    }

    console.log(
      `[BackgroundSim] Found ${gamesToSimulate.length} games to simulate out of ${weekGames.length} total games`
    );

    // Initialize week tracking
    if (!this.weekSimulations.has(week)) {
      this.weekSimulations.set(week, new Set());
    }

    // Start a worker for each game in parallel for faster initialization
    const startPromises = gamesToSimulate.map(async (game) => {
      try {
        await this.startGameSimulation(
          game.id,
          game.homeTeamId,
          game.awayTeamId,
          game.seasonId,
          week,
          simulationSpeed
        );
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

      // Load team abbreviations
      const [homeAbbr, awayAbbr] = await Promise.all([
        this.loadTeamAbbreviation(homeTeamId),
        this.loadTeamAbbreviation(awayTeamId),
      ]);

      // Merge player names from both teams
      const playerNames = new Map<string, string>();
      homePlayers.playerNames.forEach((name, id) => playerNames.set(id, name));
      awayPlayers.playerNames.forEach((name, id) => playerNames.set(id, name));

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
        ...(homePlayers.qb !== undefined ? { homeQB: homePlayers.qb } : {}),
        ...(awayPlayers.qb !== undefined ? { awayQB: awayPlayers.qb } : {}),
        homeRBs: homePlayers.rbs,
        awayRBs: awayPlayers.rbs,
        homeWRs: homePlayers.wrs,
        awayWRs: awayPlayers.wrs,
        playersWithStats: new Set<string>(),
        ...(homeAbbr !== undefined ? { homeTeamAbbreviation: homeAbbr } : {}),
        ...(awayAbbr !== undefined ? { awayTeamAbbreviation: awayAbbr } : {}),
        playerNames,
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
          possessions: 0,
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
          possessions: 0,
        },
      };

      // If away team has first possession, they start at home's 20 (yardLine = 80 from home perspective)
      if (worker.possession === 'away') {
        worker.yardLine = 80;
      }

      // Start interval for play execution
      const intervalId = setInterval(() => {
        void this.executeBackgroundPlay(gameId);
      }, playInterval);

      worker.intervalId = intervalId;
      this.workers.set(gameId, worker);

      // Calculate estimated completion time
      const estimatedPlays = 103; // 3600s / 35s avg per play
      const estimatedSeconds = Math.round((estimatedPlays * playInterval) / 1000);
      const estimatedMinutes = (estimatedSeconds / 60).toFixed(1);
      const homeTeamAbbr = await this.getTeamAbbreviation(homeTeamId);
      const awayTeamAbbr = await this.getTeamAbbreviation(awayTeamId);
      console.log(
        `[BackgroundSim] Worker started: ${awayTeamAbbr} @ ${homeTeamAbbr} (${playInterval}ms/play, est: ${estimatedMinutes}min)`
      );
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
   * Returns players with OVR for weighted selection
   */
  private async loadTeamPlayers(teamId: string): Promise<{
    qb?: string;
    rbs: PlayerWithOVR[];
    wrs: PlayerWithOVR[];
    playerNames: Map<string, string>;
  }> {
    try {
      const db = getDatabase();
      if (!db) return { rbs: [], wrs: [], playerNames: new Map() };

      const teamPlayers = await db.select().from(players).where(eq(players.teamId, teamId));

      const playerNames = new Map<string, string>();
      teamPlayers.forEach((p) => {
        if (p.firstName && p.lastName) {
          playerNames.set(p.id, `${p.firstName} ${p.lastName}`);
        }
      });

      const qb = teamPlayers.find((p) => p.position === 'QB')?.id;
      const rbs = teamPlayers
        .filter((p) => p.position === 'RB')
        .map((p) => ({ id: p.id, ovr: p.overallRating || 70 }))
        .sort((a, b) => b.ovr - a.ovr)
        .slice(0, 3);
      const wrs = teamPlayers
        .filter((p) => p.position === 'WR')
        .map((p) => ({ id: p.id, ovr: p.overallRating || 70 }))
        .sort((a, b) => b.ovr - a.ovr)
        .slice(0, 5);

      return { ...(qb !== undefined ? { qb } : {}), rbs, wrs, playerNames };
    } catch (error) {
      console.error(`[BackgroundSim] Error loading players for team ${teamId}:`, error);
      return { rbs: [], wrs: [], playerNames: new Map() };
    }
  }

  /**
   * Load team abbreviation
   */
  private async loadTeamAbbreviation(teamId: string): Promise<string | undefined> {
    try {
      const db = getDatabase();
      if (!db) return undefined;

      const teamData = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      const row = teamData[0];
      return row?.abbreviation;
    } catch (error) {
      console.error(`[BackgroundSim] Error loading team abbreviation for ${teamId}:`, error);
      return undefined;
    }
  }

  /**
   * Weighted random selection based on OVR
   * Higher OVR = higher probability of being selected
   */
  private weightedPickByOVR(players: PlayerWithOVR[]): string | undefined {
    if (players.length === 0) return undefined;
    const first = players[0];
    if (players.length === 1) return first?.id;

    const totalOVR = players.reduce((sum, p) => sum + p.ovr, 0);
    let random = Math.random() * totalOVR;

    for (const player of players) {
      random -= player.ovr;
      if (random <= 0) {
        return player.id;
      }
    }

    return first?.id;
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

          // Track receiver stats (weighted by OVR)
          if (wrs && wrs.length > 0) {
            const receiverId = this.weightedPickByOVR(wrs);
            if (receiverId) {
              const receiverUpdates: Record<string, number> = {
                receptions: 1,
                receivingYards: playResult.yards,
                targets: 1,
              };
              if (playResult.result === 'touchdown') {
                receiverUpdates.receivingTouchdowns = 1;
                updates.passingTouchdowns = 1;
              }
              await playerStatsTrackerService.batchUpdateStats(
                receiverId,
                worker.seasonId,
                receiverUpdates
              );
              worker.playersWithStats.add(receiverId);
            }
          }
        } else if (playResult.result === 'incomplete') {
          // Track incomplete target to a receiver (weighted by OVR)
          if (wrs && wrs.length > 0) {
            const receiverId = this.weightedPickByOVR(wrs);
            if (receiverId) {
              await playerStatsTrackerService.batchUpdateStats(receiverId, worker.seasonId, {
                targets: 1,
              });
              worker.playersWithStats.add(receiverId);
            }
          }
        } else if (playResult.result === 'interception') {
          updates.interceptions = 1;
        } else if (playResult.result === 'sack') {
          updates.passingYards = playResult.yards; // Negative yards
        }

        await playerStatsTrackerService.batchUpdateStats(qb, worker.seasonId, updates);
        worker.playersWithStats.add(qb);
      }

      // Rushing plays (weighted by OVR)
      if (playType === 'run' && rbs && rbs.length > 0) {
        const runnerId = this.weightedPickByOVR(rbs);
        if (runnerId) {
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
      console.error(
        `[BackgroundSim] Error tracking player stats for game ${worker.gameId}:`,
        error
      );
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

      if (
        playType === 'pass' &&
        (playResult.result === 'complete' || playResult.result === 'touchdown')
      ) {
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
      console.log(
        `[FieldGoal] Attempt recorded. Result: ${playResult.result}, Made: ${teamStats.fieldGoalsMade}/${teamStats.fieldGoalsAttempted}`
      );
      if (playResult.result === 'field_goal_good') {
        teamStats.fieldGoalsMade += 1;
      }
    }

    // Track turnovers
    if (playResult.result === 'interception' || playResult.result === 'fumble') {
      teamStats.turnovers += 1;
    }

    // Track first downs (check if yards gained >= distance needed)
    if (
      playResult.yards >= previousDistance &&
      !['punt', 'field_goal', 'kickoff'].includes(playType)
    ) {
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
      // Execute opening kickoff if this is the first play of the game
      if (worker.playCount === 0) {
        // Determine who kicks off (coin toss winner usually defers, so we'll randomize)
        // For simplicity, the team with "possession" will receive the kickoff
        const kickingTeam = worker.possession === 'home' ? 'away' : 'home';

        // Set kicking team's position for kickoff
        worker.possession = kickingTeam;
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking from own 35 (yardline from home perspective)

        // Execute kickoff
        const kickoffResult = this.executePlay('kickoff', worker);

        // Track the kickoff play
        await db.insert(plays).values({
          id: uuidv4(),
          gameId,
          quarter: worker.quarter,
          time: `${Math.floor(worker.timeRemaining / 60)}:${(worker.timeRemaining % 60).toString().padStart(2, '0')}`,
          down: 1,
          distance: 10,
          yardLine: worker.yardLine,
          playType: 'kickoff',
          result: kickoffResult.result,
          yardsGained: kickoffResult.yards,
          playerId: kickoffResult.playerId || null,
          secondaryPlayerId: kickoffResult.receiverId || null,
          description: kickoffResult.description,
          teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
          isScoring: false,
        });

        // Update yard line based on kickoff result
        worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

        // Flip possession to receiving team (they now have the ball)
        worker.possession = kickingTeam === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;

        // Record possession for kicking team (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      }

      // Check if game is over (4th quarter, time expired)
      if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
        await this.completeGame(gameId);
        return;
      }

      // Safety valve: prevent infinite games (normal games have ~100-120 plays)
      if (worker.playCount > 200) {
        console.warn(
          `[BackgroundSim] Game ${gameId} exceeded max plays (${worker.playCount}), auto-completing to prevent corruption`
        );
        await this.completeGame(gameId);
        return;
      }

      // Format time for play description
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      // Determine play type based on down, distance, and field position
      const playType = this.determinePlayType(worker.down, worker.distance, worker.yardLine);
      const playResult = this.executePlay(playType, worker);

      // Track team game stats
      this.trackTeamStats(worker, playType, playResult);

      // Track player stats
      await this.trackPlayerStats(worker, playType, playResult);

      // Save play to database
      const isScoring = playResult.points > 0;
      const isTurnover =
        playResult.result === 'turnover' ||
        playResult.result === 'interception' ||
        playResult.result === 'fumble';

      await db.insert(plays).values({
        id: uuidv4(),
        gameId: worker.gameId,
        quarter: worker.quarter,
        time: timeStr,
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        playType: playType as
          | 'run'
          | 'pass'
          | 'punt'
          | 'field_goal'
          | 'kickoff'
          | 'extra_point'
          | 'two_point_conversion'
          | 'kneel'
          | 'spike',
        result: playResult.result,
        yardsGained: playResult.yards,
        playerId: playResult.playerId || null,
        description: playResult.description,
        teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
        isScoring,
      });

      // CRITICAL: Save scoring team BEFORE possession changes (needed for correct possession flip after TD/FG)
      const scoringTeam = worker.possession;

      // Update possession and downs
      if (isTurnover) {
        // Turnover - flip possession
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
        // Record possession for team that lost the ball (they just had it)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      } else if (playResult.result === 'touchdown') {
        // Touchdown + extra point completed, execute kickoff
        // Flip possession to RECEIVING team (opponent of scoring team)
        // The scoring team will kick off, so the OTHER team receives
        worker.possession = scoringTeam === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

        // Execute kickoff (with receiving team as "possession" for yard line calculation)
        const kickoffResult = this.executePlay('kickoff', worker);

        // Track the kickoff play
        await db.insert(plays).values({
          id: uuidv4(),
          gameId,
          quarter: worker.quarter,
          time: `${Math.floor(worker.timeRemaining / 60)}:${(worker.timeRemaining % 60).toString().padStart(2, '0')}`,
          down: 1,
          distance: 10,
          yardLine: worker.yardLine,
          playType: 'kickoff',
          result: kickoffResult.result,
          yardsGained: kickoffResult.yards,
          playerId: kickoffResult.playerId || null,
          secondaryPlayerId: kickoffResult.receiverId || null,
          description: kickoffResult.description,
          teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId, // Kicking team recorded
          isScoring: false,
        });

        // Update yard line based on kickoff result (receiving team's yard line)
        worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));
        // possession stays with receiving team (already set above)
        // Record possession for scoring team (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      } else if (playResult.result === 'field_goal') {
        // Field goal completed, execute kickoff
        // Flip possession to RECEIVING team (opponent of scoring team)
        // The scoring team will kick off, so the OTHER team receives
        worker.possession = scoringTeam === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

        // Execute kickoff (with receiving team as "possession" for yard line calculation)
        const kickoffResult = this.executePlay('kickoff', worker);

        // Track the kickoff play
        await db.insert(plays).values({
          id: uuidv4(),
          gameId,
          quarter: worker.quarter,
          time: `${Math.floor(worker.timeRemaining / 60)}:${(worker.timeRemaining % 60).toString().padStart(2, '0')}`,
          down: 1,
          distance: 10,
          yardLine: worker.yardLine,
          playType: 'kickoff',
          result: kickoffResult.result,
          yardsGained: kickoffResult.yards,
          playerId: kickoffResult.playerId || null,
          secondaryPlayerId: kickoffResult.receiverId || null,
          description: kickoffResult.description,
          teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId, // Kicking team recorded
          isScoring: false,
        });

        // Update yard line based on kickoff result (receiving team's yard line)
        worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));
        // possession stays with receiving team (already set above)
        // Record possession for scoring team (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      } else if (playResult.result === 'punt') {
        // Punt - possession changes to other team
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        // yardLine stays where it landed after punt (set in executePlay)
        // Record possession for punting team (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      } else if (playResult.yards >= worker.distance) {
        // First down
        worker.down = 1;
        worker.distance = 10;
        // Don't advance yardLine if it's a touchdown (already set in executePlay)
        if (playResult.result !== 'touchdown') {
          worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
        }
      } else {
        // Didn't get first down
        worker.down++;
        worker.distance -= playResult.yards;
        // Don't advance yardLine if it's a touchdown (already set in executePlay)
        if (playResult.result !== 'touchdown') {
          worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
        }
      }

      // Handle touchdown points (6 points) + extra point (1 point, ~94% success rate in NFL)
      if (playResult.result === 'touchdown' && playResult.points > 0) {
        // CRITICAL FIX: Use scoringTeam (saved BEFORE possession flip) not worker.possession
        if (scoringTeam === 'home') {
          worker.homeScore += playResult.points;
        } else {
          worker.awayScore += playResult.points;
        }

        // Attempt extra point (~94% success rate)
        const xpSuccess = Math.random() < 0.94;
        if (xpSuccess) {
          if (scoringTeam === 'home') {
            worker.homeScore += 1;
          } else {
            worker.awayScore += 1;
          }
        }
      }

      // Handle field goal points (3 points)
      if (playResult.result === 'field_goal' && playResult.points > 0) {
        // CRITICAL FIX: Use scoringTeam (saved BEFORE possession flip) not worker.possession
        if (scoringTeam === 'home') {
          worker.homeScore += playResult.points;
        } else {
          worker.awayScore += playResult.points;
        }
        worker.lastScoringTeam = scoringTeam;
      }

      // Handle safety (2 points for other team)
      if (playResult.result === 'safety') {
        // CRITICAL: Use scoringTeam (saved BEFORE possession flip) not worker.possession
        if (scoringTeam === 'home') {
          worker.awayScore += 2;
        } else {
          worker.homeScore += 2;
        }
        worker.lastScoringTeam = scoringTeam === 'home' ? 'away' : 'home';

        // After safety, kick the ball to the other team (free kick)
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = worker.possession === 'home' ? 35 : 65; // Free kick from 35 (yardline from home perspective)
        // Record possession for team that gave up the safety (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      }

      // Check for turnover on downs
      if (worker.down > 4) {
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
        // Record possession for team that turned it over on downs (they just had the ball)
        recordPossession(
          worker,
          worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
        );
      }

      // Handle end of quarter
      if (worker.timeRemaining <= 0 && worker.quarter < 4) {
        const previousQuarter = worker.quarter;
        worker.quarter++;
        worker.timeRemaining = 900;

        // After 1st and 3rd quarters, execute kickoff to start next half
        if (previousQuarter === 1 || previousQuarter === 3) {
          // Flip possession for kickoff (other team receives)
          worker.possession = worker.possession === 'home' ? 'away' : 'home';
          worker.down = 1;
          worker.distance = 10;
          worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

          // Execute kickoff
          const kickoffResult = this.executePlay('kickoff', worker);

          // Track the kickoff play
          await db.insert(plays).values({
            id: uuidv4(),
            gameId,
            quarter: worker.quarter,
            time: `${Math.floor(worker.timeRemaining / 60)}:${(worker.timeRemaining % 60).toString().padStart(2, '0')}`,
            down: 1,
            distance: 10,
            yardLine: worker.yardLine,
            playType: 'kickoff',
            result: kickoffResult.result,
            yardsGained: kickoffResult.yards,
            playerId: kickoffResult.playerId || null,
            secondaryPlayerId: kickoffResult.receiverId || null,
            description: kickoffResult.description,
            teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
            isScoring: false,
          });

          // Update yard line based on kickoff result
          worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

          // Flip possession to receiving team
          worker.possession = worker.possession === 'home' ? 'away' : 'home';
        } else {
          // After 2nd quarter (halftime), just flip possession, no kickoff
          worker.possession = worker.possession === 'home' ? 'away' : 'home';
          worker.down = 1;
          worker.distance = 10;
          worker.yardLine = 20;
        }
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

  private determinePlayType(down: number, distance: number, yardLine: number): string {
    const roll = Math.random();

    if (distance > 8 && down <= 2) {
      // Heavy run on early downs
      if (roll < 0.6) return 'run';
      return 'pass';
    }

    if (down === 4) {
      // Calculate field goal distance
      const yardsToEndzone = 100 - yardLine;
      const fgDistance = yardsToEndzone + 17; // Add 17 yards for snap + hold
      const isInShortFGRange = fgDistance <= 30; // 30-yard FG or shorter = almost automatic
      const isInFGRange = fgDistance <= 50; // 50-yard FG or shorter = makeable
      const isInLongFGRange = fgDistance <= 55; // 55-yard FG or shorter = possible

      // Go for it on 4th & very short (1-2 yards) when very close to endzone
      if (distance <= 2 && yardsToEndzone <= 3) {
        // 1st & goal from 2 or less - go for it
        if (roll < 0.7) return 'pass';
        return 'run';
      }

      // Field goal range - prioritize FG when in range
      if (isInShortFGRange) {
        // 30 yards or less - almost automatic, always kick
        return 'field_goal';
      }

      if (isInFGRange) {
        // 50 yards or less - good chance, usually kick
        if (distance <= 2) {
          // 4th & short - might go for it
          if (roll < 0.3) return 'pass';
          return 'field_goal';
        }
        return 'field_goal';
      }

      if (isInLongFGRange) {
        // 50-55 yards - 50/50 chance
        if (roll < 0.5) return 'field_goal';
      }

      // Punt if not in FG range and distance is too long
      if (distance > 4) {
        return 'punt';
      }

      // Go for it on 4th & short-medium when close to midfield or in enemy territory
      if (yardLine >= 50 || (yardLine >= 40 && distance <= 3)) {
        if (roll < 0.6) return 'pass';
        return 'run';
      }

      return 'punt';
    }

    // Standard play calling (NFL balanced: ~53% pass, 47% run)
    if (roll < 0.47) return 'run';
    return 'pass';
  }

  private executePlay(playType: string, worker: BackgroundGameWorker): PlayResult {
    const roll = Math.random();
    let yards = 0;
    let result = '';
    let points = 0;
    let playerId: string | undefined;
    let receiverId: string | undefined;
    let description = '';

    const teamAbbr =
      worker.possession === 'home'
        ? worker.homeTeamAbbreviation || 'Home'
        : worker.awayTeamAbbreviation || 'Away';
    const defenseAbbr =
      worker.possession === 'home'
        ? worker.awayTeamAbbreviation || 'Away'
        : worker.homeTeamAbbreviation || 'Home';
    const isHome = worker.possession === 'home';
    const qb = isHome ? worker.homeQB : worker.awayQB;
    const rbs = isHome ? worker.homeRBs : worker.awayRBs;
    const wrs = isHome ? worker.homeWRs : worker.awayWRs;

    switch (playType) {
      case 'run': {
        // NFL realistic rushing distribution (YPC ~4.2-4.5)
        const selectedRB = rbs && rbs.length > 0 ? this.weightedPickByOVR(rbs) : undefined;
        const rbName = selectedRB ? worker.playerNames.get(selectedRB) : null;
        const qbName = qb ? worker.playerNames.get(qb) : null;

        if (roll < 0.015) {
          result = 'fumble';
          receiverId = selectedRB;
          description = `${defenseAbbr} team recovers fumble!${rbName ? ` (Fumble by ${rbName})` : ''}`;
        } else if (roll < 0.095) {
          // Tackle for loss: 8% (reduced from 12.5%)
          yards = -(Math.floor(Math.random() * 3) + 1);
          result = 'run';
          playerId = selectedRB || qb || undefined;
          receiverId = selectedRB;
          description = rbName
            ? `${rbName} tackled for ${Math.abs(yards)} yard loss.`
            : `${teamAbbr} runner tackled for ${Math.abs(yards)} yard loss.`;
        } else if (roll < 0.955) {
          // Normal run: 86% - 2-8 yards (avg ~5)
          yards = Math.floor(Math.random() * 7) + 2;
          // Reduce yardage slightly in red zone (defense tightens)
          if (worker.yardLine >= 80) {
            yards = Math.max(1, Math.floor(yards * 0.85)); // Reduced from 0.6 to 0.85
          }
          result = 'run';
          playerId = selectedRB || qb || undefined;
          receiverId = selectedRB;
          description = rbName
            ? `${qbName ? `${qbName} to ${rbName}` : rbName} runs for ${yards} yards.`
            : `${teamAbbr} runs for ${yards} yards.`;

          // Check for touchdown - automatic if reaching end zone
          if (worker.yardLine + yards >= 100 && rbs && rbs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            const tdRB = this.weightedPickByOVR(rbs);
            const tdRBName = tdRB ? worker.playerNames.get(tdRB) : null;
            playerId = tdRB || qb || undefined;
            receiverId = tdRB;
            description = tdRBName
              ? `${qbName ? `${qbName} to ${tdRBName}` : tdRBName} ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} breaks through for a ${yards} yard TOUCHDOWN!`;
          } else if (worker.yardLine + yards >= 100 && qb) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = qb;
            description = qbName
              ? `${qbName} scrambles for a ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
          }
        } else {
          // Breakaway: 4.5% - 10-25 yards (avg ~17.5)
          yards = Math.floor(Math.random() * 16) + 10;
          // Reduce yardage slightly in red zone (defense tightens)
          if (worker.yardLine >= 80) {
            yards = Math.max(1, Math.floor(yards * 0.75)); // Reduced from 0.5 to 0.75
          }
          result = 'run';
          const breakawayRB = rbs && rbs.length > 0 ? this.weightedPickByOVR(rbs) : undefined;
          const breakawayRBName = breakawayRB ? worker.playerNames.get(breakawayRB) : null;
          playerId = breakawayRB || qb || undefined;
          receiverId = breakawayRB;
          description = breakawayRBName
            ? `${qbName ? `${qbName} to ${breakawayRBName}` : breakawayRBName} breaks free for ${yards} yards!`
            : `${teamAbbr} breaks free for a ${yards} yard run!`;

          // Check for touchdown - automatic if reaching end zone
          if (worker.yardLine + yards >= 100 && rbs && rbs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            const tdRB = this.weightedPickByOVR(rbs);
            const tdRBName = tdRB ? worker.playerNames.get(tdRB) : null;
            playerId = tdRB || qb || undefined;
            receiverId = tdRB;
            description = tdRBName
              ? `${qbName ? `${qbName} to ${tdRBName}` : tdRBName} ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} breaks free for a ${yards} yard TOUCHDOWN!`;
          } else if (worker.yardLine + yards >= 100 && qb) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            playerId = qb;
            description = qbName
              ? `${qbName} scrambles for a ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} quarterback scrambles for a ${yards} yard TOUCHDOWN!`;
          }
        }
        break;
      }

      case 'pass': {
        // NFL realistic passing distribution (completion ~61%, YPA ~7.0, ~250 yards/game)
        const passRoll = Math.random();
        const qbName = qb ? worker.playerNames.get(qb) : null;

        // Select a target receiver for all pass attempts (including incomplete)
        const targetWR = wrs && wrs.length > 0 ? this.weightedPickByOVR(wrs) : undefined;
        const targetWRName = targetWR ? worker.playerNames.get(targetWR) : null;

        if (passRoll < 0.025) {
          result = 'interception';
          receiverId = targetWR;
          description = targetWRName
            ? `${qbName ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} INTERCEPTED!`
            : `${defenseAbbr} intercepts the pass!`;
        } else if (passRoll < 0.385) {
          // Incomplete: 36% (NFL avg)
          yards = 0;
          result = 'incomplete';
          receiverId = targetWR;
          description = targetWRName
            ? `${qbName ? qbName : teamAbbr} to ${targetWRName} - incomplete.`
            : `${teamAbbr} pass is incomplete.`;
        } else if (passRoll < 0.415) {
          // Sack: 3%
          yards = -(Math.floor(Math.random() * 6) + 2);
          result = 'sack';
          playerId = qb || undefined;
          receiverId = targetWR;
          description = qbName
            ? `${qbName} SACKED for ${Math.abs(yards)} yards!`
            : `${teamAbbr} quarterback sacked for ${Math.abs(yards)} yards!`;
        } else if (passRoll < 0.875) {
          // Short complete: 46% - 4-13 yards (avg ~8.5)
          yards = Math.floor(Math.random() * 10) + 4;
          // Reduce yardage slightly in red zone (defense tightens)
          if (worker.yardLine >= 80) {
            yards = Math.max(1, Math.floor(yards * 0.9)); // Reduced from 0.7 to 0.9
          }
          result = 'complete';
          playerId = qb || undefined;
          receiverId = targetWR;
          description = targetWRName
            ? `${qbName ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} complete for ${yards} yards.`
            : `${teamAbbr} pass complete for ${yards} yards.`;

          // Check for touchdown - automatic if reaching end zone
          if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            const tdWR = this.weightedPickByOVR(wrs);
            const tdWRName = tdWR ? worker.playerNames.get(tdWR) : null;
            playerId = tdWR || qb || undefined;
            receiverId = tdWR;
            description = tdWRName
              ? `${qbName ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
          }
        } else if (passRoll < 0.97) {
          // Medium complete: 9.5% - 14-26 yards (avg ~20)
          yards = Math.floor(Math.random() * 13) + 14;
          // Reduce yardage slightly in red zone (defense tightens)
          if (worker.yardLine >= 80) {
            yards = Math.max(1, Math.floor(yards * 0.8)); // Reduced from 0.5 to 0.8
          }
          result = 'complete';
          playerId = qb || undefined;
          receiverId = targetWR;
          description = targetWRName
            ? `${qbName ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} connects for ${yards} yards.`
            : `${teamAbbr} connects for ${yards} yards.`;

          // Check for touchdown - automatic if reaching end zone
          if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            const tdWR = this.weightedPickByOVR(wrs);
            const tdWRName = tdWR ? worker.playerNames.get(tdWR) : null;
            playerId = tdWR || qb || undefined;
            receiverId = tdWR;
            description = tdWRName
              ? `${qbName ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
          }
        } else {
          // Long complete: 3% - 29-45 yards (avg ~37)
          yards = Math.floor(Math.random() * 17) + 29;
          // Reduce yardage slightly in red zone (defense tightens)
          if (worker.yardLine >= 80) {
            yards = Math.max(1, Math.floor(yards * 0.7)); // Reduced from 0.4 to 0.7
          }
          result = 'complete';
          playerId = qb || undefined;
          receiverId = targetWR;
          description = targetWRName
            ? `${qbName ? `${qbName} to ${targetWRName}` : `${teamAbbr} pass`} deep for ${yards} yards!`
            : `${teamAbbr} connects deep for ${yards} yards!`;

          // Check for touchdown - automatic if reaching end zone
          if (worker.yardLine + yards >= 100 && wrs && wrs.length > 0) {
            yards = 100 - worker.yardLine;
            result = 'touchdown';
            points = 6;
            const tdWR = this.weightedPickByOVR(wrs);
            const tdWRName = tdWR ? worker.playerNames.get(tdWR) : null;
            playerId = tdWR || qb || undefined;
            receiverId = tdWR;
            description = tdWRName
              ? `${qbName ? qbName : teamAbbr} to ${tdWRName} ${yards} yard TOUCHDOWN!`
              : `${teamAbbr} finds receiver in the endzone for a ${yards} yard TOUCHDOWN!`;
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
        // For punting team, they're losing field position (negative yards from their perspective)
        yards = -(Math.max(1, Math.min(99, newYardLine)) - worker.yardLine);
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

      case 'kickoff': {
        // NFL kickoff rules: kick from 35 yard line, return team receives
        // Touchback: ball placed at 25 yard line (~15% of kickoffs)
        const isTouchback = roll < 0.15;

        if (isTouchback) {
          // Touchback - receiving team gets ball at their 25-yard line
          result = 'touchback';
          // Calculate yards needed to place receiving team at their 25
          // If home kicks (possession='home'), away receives at their 25 = yardline 75 (from home perspective)
          // If away kicks (possession='away'), home receives at their 25 = yardline 25 (from home perspective)
          const receivingTeam25Yardline = worker.possession === 'home' ? 75 : 25;
          yards = receivingTeam25Yardline - worker.yardLine;
          description = `${teamAbbr} kicks it deep... Touchback! ${defenseAbbr} will start at their 25.`;
        } else {
          // Return play
          const kickDistance = Math.floor(Math.random() * 15) + 60; // 60-75 yard kick
          const returnYards = Math.floor(Math.random() * 40) + 10; // 10-50 yard return

          // Calculate where return ends (from kicking team's position, which is already set in worker.yardLine)
          const startAt = worker.yardLine; // Kicking team's position from home perspective
          const endAt = Math.min(99, Math.max(1, startAt + kickDistance - returnYards));

          result = 'kickoff';
          // From kicking team's perspective, they gain field position relative to opponent
          yards = endAt - startAt;
          description = `${teamAbbr} kicks it ${kickDistance} yards, ${defenseAbbr} returns it ${returnYards} yards to the ${100 - endAt}.`;
        }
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

    return {
      yards,
      result,
      points,
      ...(playerId !== undefined ? { playerId } : {}),
      ...(receiverId !== undefined ? { receiverId } : {}),
      description,
      timeElapsed: timeToAdvance,
    };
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
          possessions: worker.homeStats.possessions,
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
          possessions: worker.awayStats.possessions,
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

      const homeStats = homeStatsResult[0];
      if (homeStats) {
        console.log(
          `[BackgroundSim] Updating stats for ${homeTeamId}: ${homeStats.wins}-${homeStats.losses} → ${homeStats.wins + (homeWon ? 1 : 0)}-${homeStats.losses + (awayWon ? 1 : 0)}`
        );
        await db
          .update(teamStats)
          .set({
            wins: homeStats.wins + (homeWon ? 1 : 0),
            losses: homeStats.losses + (awayWon ? 1 : 0),
            ties: homeStats.ties + (tie ? 1 : 0),
            pointsFor: homeStats.pointsFor + homeScore,
            pointsAgainst: homeStats.pointsAgainst + awayScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, homeTeamId), eq(teamStats.seasonId, seasonId)));
      } else {
        console.warn(
          `[BackgroundSim] No stats found for home team ${homeTeamId} in season ${seasonId}`
        );
      }

      // Away team stats
      const awayStatsResult = await db
        .select()
        .from(teamStats)
        .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)))
        .limit(1);

      const awayStats = awayStatsResult[0];
      if (awayStats) {
        console.log(
          `[BackgroundSim] Updating stats for ${awayTeamId}: ${awayStats.wins}-${awayStats.losses} → ${awayStats.wins + (awayWon ? 1 : 0)}-${awayStats.losses + (homeWon ? 1 : 0)}`
        );
        await db
          .update(teamStats)
          .set({
            wins: awayStats.wins + (awayWon ? 1 : 0),
            losses: awayStats.losses + (homeWon ? 1 : 0),
            ties: awayStats.ties + (tie ? 1 : 0),
            pointsFor: awayStats.pointsFor + awayScore,
            pointsAgainst: awayStats.pointsAgainst + homeScore,
            updatedAt: new Date().toISOString(),
          })
          .where(and(eq(teamStats.teamId, awayTeamId), eq(teamStats.seasonId, seasonId)));
      } else {
        console.warn(
          `[BackgroundSim] No stats found for away team ${awayTeamId} in season ${seasonId}`
        );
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
      const winner = homeWon ? homeTeamAbbr : awayWon ? awayTeamAbbr : 'TIE';
      console.log(
        `[BackgroundSim] FINAL: ${awayTeamAbbr} ${awayScore} @ ${homeTeamAbbr} ${homeScore} (Winner: ${winner}) - ${allPlayers.length} players`
      );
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

    const db = getDatabase();
    if (!db) {
      console.warn('[BackgroundSim] Database not available for getSimulationStatus');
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

      // Fetch team stats for records
      const [homeStats, awayStats] = await Promise.all([
        db
          .select()
          .from(teamStats)
          .where(
            and(eq(teamStats.teamId, worker.homeTeamId), eq(teamStats.seasonId, worker.seasonId))
          )
          .limit(1),
        db
          .select()
          .from(teamStats)
          .where(
            and(eq(teamStats.teamId, worker.awayTeamId), eq(teamStats.seasonId, worker.seasonId))
          )
          .limit(1),
      ]);

      const homeRow = homeStats[0];
      const awayRow = awayStats[0];
      const homeRecord =
        homeRow != null
          ? `${homeRow.wins}-${homeRow.losses}${(homeRow.ties ?? 0) > 0 ? `-${homeRow.ties}` : ''}`
          : '0-0';
      const awayRecord =
        awayRow != null
          ? `${awayRow.wins}-${awayRow.losses}${(awayRow.ties ?? 0) > 0 ? `-${awayRow.ties}` : ''}`
          : '0-0';

      statuses.push({
        gameId,
        homeTeamId: worker.homeTeamId,
        awayTeamId: worker.awayTeamId,
        ...(worker.homeTeamAbbreviation !== undefined
          ? { homeTeamAbbreviation: worker.homeTeamAbbreviation }
          : {}),
        ...(worker.awayTeamAbbreviation !== undefined
          ? { awayTeamAbbreviation: worker.awayTeamAbbreviation }
          : {}),
        homeTeamRecord: homeRecord,
        awayTeamRecord: awayRecord,
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining,
        status: worker.isCompleted ? 'completed' : 'in_progress',
        ...(worker.lastPlayDescription !== undefined
          ? { lastPlayDescription: worker.lastPlayDescription }
          : {}),
        ...(worker.lastScoringTeam !== undefined
          ? { lastScoringTeam: worker.lastScoringTeam }
          : {}),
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
        const intervalId = setInterval(() => {
          void this.executeBackgroundPlay(gameId);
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
    console.log(
      `[BackgroundSim] Accelerating all simulations for week ${week} to ${acceleratedSpeed} speed`
    );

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
        const intervalId = setInterval(() => {
          void this.executeBackgroundPlay(gameId);
        }, playInterval);
        worker.intervalId = intervalId;
        acceleratedCount++;
      }
    }

    console.log(
      `[BackgroundSim] Accelerated ${acceleratedCount} games to ${playInterval}ms per play`
    );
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
   * Simulate a complete game instantly (synchronous, no delays)
   * Uses the same NFL-realistic logic as background simulation
   * Returns the final game result
   */
  async simulateGameInstant(gameId: string): Promise<{
    finalScore: { home: number; away: number };
    playsGenerated: number;
  }> {
    const db = getDatabase();
    if (!db) {
      throw new Error('Database not initialized');
    }

    console.log(`[BackgroundSim] Simulating game ${gameId} instantly with play-by-play logic`);

    // Get the game
    const game = await db.select().from(games).where(eq(games.id, gameId)).limit(1);

    const gameData = game[0];
    if (!gameData) {
      throw new Error(`Game ${gameId} not found`);
    }

    // Update game status to in_progress
    await db
      .update(games)
      .set({
        status: 'in_progress',
        quarter: 1,
        timeRemaining: '15:00',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(games.id, gameId));

    // Load key players for both teams
    const [homePlayers, awayPlayers] = await Promise.all([
      this.loadTeamPlayers(gameData.homeTeamId),
      this.loadTeamPlayers(gameData.awayTeamId),
    ]);

    // Load team abbreviations
    const [homeAbbr, awayAbbr] = await Promise.all([
      this.loadTeamAbbreviation(gameData.homeTeamId),
      this.loadTeamAbbreviation(gameData.awayTeamId),
    ]);

    // Merge player names from both teams
    const playerNames = new Map<string, string>();
    homePlayers.playerNames.forEach((name, id) => playerNames.set(id, name));
    awayPlayers.playerNames.forEach((name, id) => playerNames.set(id, name));

    // Create initial worker with all required fields
    const worker: BackgroundGameWorker = {
      gameId,
      intervalId: null as unknown as NodeJS.Timeout,
      homeTeamId: gameData.homeTeamId,
      awayTeamId: gameData.awayTeamId,
      seasonId: gameData.seasonId,
      week: gameData.week,
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 900, // 15 minutes in seconds
      down: 1,
      distance: 10,
      yardLine: 25, // Start at own 25 (touchback)
      possession: Math.random() < 0.5 ? 'home' : 'away',
      isCompleted: false,
      playCount: 0,
      lastUpdate: new Date(),
      ...(homePlayers.qb !== undefined ? { homeQB: homePlayers.qb } : {}),
      ...(awayPlayers.qb !== undefined ? { awayQB: awayPlayers.qb } : {}),
      homeRBs: homePlayers.rbs,
      awayRBs: awayPlayers.rbs,
      homeWRs: homePlayers.wrs,
      awayWRs: awayPlayers.wrs,
      playersWithStats: new Set<string>(),
      ...(homeAbbr !== undefined ? { homeTeamAbbreviation: homeAbbr } : {}),
      ...(awayAbbr !== undefined ? { awayTeamAbbreviation: awayAbbr } : {}),
      playerNames,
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
        possessions: 0,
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
        possessions: 0,
      },
    };

    // If away team has first possession, they start at home's 25 (yardLine = 75 from home perspective)
    if (worker.possession === 'away') {
      worker.yardLine = 75;
    }

    // Store worker temporarily
    this.workers.set(gameId, worker);

    let playsGenerated = 0;

    // Run all plays instantly without delays
    while (!worker.isCompleted) {
      await this.executeBackgroundPlay(gameId);
      playsGenerated++;

      // Safety check to prevent infinite loops
      if (playsGenerated > 500) {
        console.error(
          `[BackgroundSim] Game ${gameId} exceeded max plays (500), forcing completion`
        );
        worker.isCompleted = true;
        worker.quarter = 4;
        worker.timeRemaining = 0;
      }
    }

    // Get final scores
    const finalScore = {
      home: worker.homeScore,
      away: worker.awayScore,
    };

    // Clean up worker
    this.workers.delete(gameId);

    console.log(
      `[BackgroundSim] Game ${gameId} completed instantly with ${playsGenerated} plays. Final score: ${finalScore.home}-${finalScore.away}`
    );

    return {
      finalScore,
      playsGenerated,
    };
  }

  /**
   * Get active worker count
   */
  getActiveWorkerCount(): number {
    return this.workers.size;
  }

  /**
   * Execute a single play for a live game (user-controlled)
   * This is the main entry point for Flow #2: Live Game Play
   *
   * @param gameId - The game ID
   * @param playType - The type of play to execute ('run', 'pass', 'punt', 'field_goal', 'kickoff')
   * @param tacticalDecision - Optional tactical decision ('punt', 'field_goal', 'go_for_it' for 4th down)
   * @returns The play result and updated game state
   */
  async executeLivePlay(
    gameId: string,
    playType:
      | 'run'
      | 'pass'
      | 'punt'
      | 'field_goal'
      | 'kickoff'
      | 'extra_point'
      | 'two_point_conversion'
      | 'kneel'
      | 'spike',
    tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it'
  ): Promise<{
    play: {
      quarter: number;
      time: string;
      down: number;
      distance: number;
      yardLine: number;
      playType: string;
      result: string;
      yardsGained: number;
      description: string;
      points: number;
    };
    gameState: {
      homeScore: number;
      awayScore: number;
      quarter: number;
      timeRemaining: string;
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
      isCompleted: boolean;
    };
    nextDown: {
      down: number;
      distance: number;
      yardLine: number;
      possession: 'home' | 'away';
      fieldPosition?: string;
    };
  }> {
    const db = getDatabase();
    if (!db) {
      throw new Error('Database not available');
    }

    // Get or initialize worker for this game
    let worker = this.workers.get(gameId);

    if (!worker) {
      // Load game from database to initialize worker
      const gameData = await db.select().from(games).where(eq(games.id, gameId)).limit(1);

      const game = gameData[0];
      if (!game) {
        throw new Error(`Game ${gameId} not found`);
      }

      // Load players for both teams
      const [homePlayers, awayPlayers] = await Promise.all([
        this.loadTeamPlayers(game.homeTeamId),
        this.loadTeamPlayers(game.awayTeamId),
      ]);

      // Load team abbreviations
      const [homeAbbr, awayAbbr] = await Promise.all([
        this.loadTeamAbbreviation(game.homeTeamId),
        this.loadTeamAbbreviation(game.awayTeamId),
      ]);

      // Merge player names from both teams
      const playerNames = new Map<string, string>();
      homePlayers.playerNames.forEach((name, id) => playerNames.set(id, name));
      awayPlayers.playerNames.forEach((name, id) => playerNames.set(id, name));

      // Parse time remaining (format: "MM:SS")
      const timeParts = (game.timeRemaining || '15:00').split(':');
      const timeRemaining =
        parseInt(timeParts[0] ?? '15', 10) * 60 + parseInt(timeParts[1] ?? '0', 10);

      // Create worker
      worker = {
        gameId,
        intervalId: null as unknown as NodeJS.Timeout,
        homeTeamId: game.homeTeamId,
        awayTeamId: game.awayTeamId,
        seasonId: game.seasonId,
        week: game.week,
        homeScore: game.homeScore || 0,
        awayScore: game.awayScore || 0,
        quarter: game.quarter || 1,
        timeRemaining,
        down: 1,
        distance: 10,
        yardLine: 20,
        possession: Math.random() < 0.5 ? 'home' : 'away',
        isCompleted: false,
        playCount: 0,
        lastUpdate: new Date(),
        ...(homePlayers.qb !== undefined ? { homeQB: homePlayers.qb } : {}),
        ...(awayPlayers.qb !== undefined ? { awayQB: awayPlayers.qb } : {}),
        homeRBs: homePlayers.rbs,
        awayRBs: awayPlayers.rbs,
        homeWRs: homePlayers.wrs,
        awayWRs: awayPlayers.wrs,
        playersWithStats: new Set<string>(),
        ...(homeAbbr !== undefined ? { homeTeamAbbreviation: homeAbbr } : {}),
        ...(awayAbbr !== undefined ? { awayTeamAbbreviation: awayAbbr } : {}),
        playerNames,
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
          possessions: 0,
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
          possessions: 0,
        },
      };

      this.workers.set(gameId, worker);
    }

    // Execute opening kickoff if this is the first play of the game
    if (worker.playCount === 0) {
      // Determine who kicks off (coin toss winner usually defers, so we'll randomize)
      // For simplicity, the team with "possession" will receive the kickoff
      const kickingTeam = worker.possession === 'home' ? 'away' : 'home';

      // Set kicking team's position for kickoff
      worker.possession = kickingTeam;
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking from own 35 (yardline from home perspective)

      // Execute kickoff
      const kickoffResult = this.executePlay('kickoff', worker);

      // Track the kickoff play
      const kickoffTime = `${Math.floor(worker.timeRemaining / 60)}:${(worker.timeRemaining % 60).toString().padStart(2, '0')}`;
      await db.insert(plays).values({
        id: uuidv4(),
        gameId: worker.gameId,
        quarter: worker.quarter,
        time: kickoffTime,
        down: 1,
        distance: 10,
        yardLine: worker.yardLine,
        playType: 'kickoff',
        result: kickoffResult.result,
        yardsGained: kickoffResult.yards,
        playerId: kickoffResult.playerId || null,
        secondaryPlayerId: kickoffResult.receiverId || null,
        description: kickoffResult.description,
        teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
        isScoring: false,
      });

      // Update yard line based on kickoff result
      worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

      // Flip possession to receiving team (they now have the ball)
      worker.possession = kickingTeam === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;

      // Record possession for kicking team (they just had the ball)
      recordPossession(
        worker,
        worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId
      );
    }

    // Override playType based on tactical decision (for 4th down)
    if (worker.down === 4 && tacticalDecision) {
      if (tacticalDecision === 'punt') {
        playType = 'punt';
      } else if (tacticalDecision === 'field_goal') {
        playType = 'field_goal';
      }
      // If 'go_for_it', keep the original playType (run or pass)
    }

    // Check if game is already over
    if (worker.isCompleted) {
      throw new Error('Game is already completed');
    }

    // Check if game should be over (4th quarter, time expired)
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      await this.completeGame(gameId);
      worker.isCompleted = true;
      throw new Error('Game is over');
    }

    // Store initial state for response
    const initialQuarter = worker.quarter;

    // Execute the play using the NFL-realistic engine
    const playResult = this.executePlay(playType, worker);

    // Track team game stats
    this.trackTeamStats(worker, playType, playResult);

    // Track player stats
    await this.trackPlayerStats(worker, playType, playResult);

    // Format time for play description
    const minutes = Math.floor(worker.timeRemaining / 60);
    const seconds = worker.timeRemaining % 60;
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Save play to database
    const isScoring = playResult.points > 0;
    const isTurnover =
      playResult.result === 'turnover' ||
      playResult.result === 'interception' ||
      playResult.result === 'fumble';

    await db.insert(plays).values({
      id: uuidv4(),
      gameId: worker.gameId,
      quarter: worker.quarter,
      time: timeStr,
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      playType,
      result: playResult.result,
      yardsGained: playResult.yards,
      playerId: playResult.playerId || null,
      description: playResult.description,
      teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
      isScoring,
    });

    // Store play result for response (before modifying state)
    const isHome = worker.possession === 'home';
    const teamAbbreviation = isHome ? worker.homeTeamAbbreviation : worker.awayTeamAbbreviation;
    const playerName = playResult.playerId
      ? worker.playerNames.get(playResult.playerId)
      : undefined;

    const playResponse = {
      quarter: initialQuarter,
      time: timeStr,
      down: worker.down,
      distance: worker.distance,
      yardLine: worker.yardLine,
      playType,
      result: playResult.result,
      yardsGained: playResult.yards,
      description: playResult.description,
      points: playResult.points,
      playerName,
      teamAbbreviation,
    };

    // CRITICAL: Save scoring team BEFORE possession changes (needed for correct point tracking)
    // This must be saved here because possession may change in the logic below
    const scoringTeam = worker.possession;

    // Update possession and downs (same logic as executeBackgroundPlay)
    if (isTurnover) {
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    } else if (playResult.result === 'touchdown') {
      // Touchdown + extra point completed, execute kickoff
      // scoringTeam was saved above (before possession changes)

      // Flip possession to RECEIVING team (opponent of scoring team)
      // The scoring team will kick off, so the OTHER team receives
      worker.possession = scoringTeam === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

      // Execute kickoff (with receiving team as "possession" for yard line calculation)
      const kickoffResult = this.executePlay('kickoff', worker);

      // Track the kickoff play
      await db.insert(plays).values({
        id: uuidv4(),
        gameId: worker.gameId,
        quarter: worker.quarter,
        time: timeStr,
        down: 1,
        distance: 10,
        yardLine: worker.yardLine,
        playType: 'kickoff',
        result: kickoffResult.result,
        yardsGained: kickoffResult.yards,
        playerId: kickoffResult.playerId || null,
        secondaryPlayerId: kickoffResult.receiverId || null,
        description: kickoffResult.description,
        teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId, // Kicking team recorded
        isScoring: false,
      });

      // Update yard line based on kickoff result (receiving team's yard line)
      worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));
      // possession stays with receiving team (already set above)
    } else if (playResult.result === 'field_goal') {
      // Field goal completed, execute kickoff
      // scoringTeam was saved above (before possession changes)

      // Flip possession to RECEIVING team (opponent of scoring team)
      // The scoring team will kick off, so the OTHER team receives
      worker.possession = scoringTeam === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

      // Execute kickoff (with receiving team as "possession" for yard line calculation)
      const kickoffResult = this.executePlay('kickoff', worker);

      // Track the kickoff play
      await db.insert(plays).values({
        id: uuidv4(),
        gameId: worker.gameId,
        quarter: worker.quarter,
        time: timeStr,
        down: 1,
        distance: 10,
        yardLine: worker.yardLine,
        playType: 'kickoff',
        result: kickoffResult.result,
        yardsGained: kickoffResult.yards,
        playerId: kickoffResult.playerId || null,
        secondaryPlayerId: kickoffResult.receiverId || null,
        description: kickoffResult.description,
        teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId, // Kicking team recorded
        isScoring: false,
      });

      // Update yard line based on kickoff result (receiving team's yard line)
      worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));
      // possession stays with receiving team (already set above)
    } else if (playResult.result === 'punt') {
      // Punt - possession changes to other team
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      // yardLine stays where it landed after punt (set in executePlay)
    } else if (playResult.yards >= worker.distance) {
      // First down
      worker.down = 1;
      worker.distance = 10;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    } else {
      // Didn't get first down
      worker.down++;
      worker.distance -= playResult.yards;
      if (playResult.result !== 'touchdown') {
        worker.yardLine = Math.min(100, worker.yardLine + playResult.yards);
      }
    }

    // Handle touchdown points
    if (playResult.result === 'touchdown' && playResult.points > 0) {
      // CRITICAL FIX: Use scoringTeam (saved BEFORE possession flip) not worker.possession
      if (scoringTeam === 'home') {
        worker.homeScore += playResult.points;
      } else {
        worker.awayScore += playResult.points;
      }

      // Attempt extra point (~94% success rate)
      const xpSuccess = Math.random() < 0.94;
      if (xpSuccess) {
        if (scoringTeam === 'home') {
          worker.homeScore += 1;
        } else {
          worker.awayScore += 1;
        }
      }

      // Save extra point play
      const minutes = Math.floor(worker.timeRemaining / 60);
      const seconds = worker.timeRemaining % 60;
      const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      const teamAbbr =
        scoringTeam === 'home'
          ? worker.homeTeamAbbreviation || 'Home'
          : worker.awayTeamAbbreviation || 'Away';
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
        teamId: scoringTeam === 'home' ? worker.homeTeamId : worker.awayTeamId,
        isScoring: xpSuccess,
      });

      worker.lastScoringTeam = scoringTeam;
    }

    // Handle field goal points (3 points)
    if (playResult.result === 'field_goal' && playResult.points > 0) {
      // CRITICAL FIX: Use scoringTeam (saved BEFORE possession flip) not worker.possession
      if (scoringTeam === 'home') {
        worker.homeScore += playResult.points;
      } else {
        worker.awayScore += playResult.points;
      }
      worker.lastScoringTeam = scoringTeam;
    }

    // Handle safety (2 points for other team)
    if (playResult.result === 'safety') {
      if (worker.possession === 'home') {
        worker.awayScore += 2;
      } else {
        worker.homeScore += 2;
      }
      worker.lastScoringTeam = worker.possession === 'home' ? 'away' : 'home';

      // After safety, kick the ball to the other team (free kick)
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = worker.possession === 'home' ? 35 : 65; // Free kick from 35 (yardline from home perspective)
    }

    // Check for turnover on downs
    if (worker.down > 4) {
      worker.possession = worker.possession === 'home' ? 'away' : 'home';
      worker.down = 1;
      worker.distance = 10;
      worker.yardLine = 20;
    }

    // Handle end of quarter
    if (worker.timeRemaining <= 0 && worker.quarter < 4) {
      const previousQuarter = worker.quarter;
      worker.quarter++;
      worker.timeRemaining = 900;

      // After 1st and 3rd quarters, execute kickoff to start next half
      if (previousQuarter === 1 || previousQuarter === 3) {
        // Flip possession for kickoff (other team receives)
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = worker.possession === 'home' ? 35 : 65; // Kicking team kicks from their 35 (yardline from home perspective)

        // Execute kickoff
        const kickoffResult = this.executePlay('kickoff', worker);

        // Track the kickoff play
        await db.insert(plays).values({
          id: uuidv4(),
          gameId: worker.gameId,
          quarter: worker.quarter,
          time: '15:00',
          down: 1,
          distance: 10,
          yardLine: worker.yardLine,
          playType: 'kickoff',
          result: kickoffResult.result,
          yardsGained: kickoffResult.yards,
          playerId: kickoffResult.playerId || null,
          secondaryPlayerId: kickoffResult.receiverId || null,
          description: kickoffResult.description,
          teamId: worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId,
          isScoring: false,
        });

        // Update yard line based on kickoff result
        worker.yardLine = Math.min(100, Math.max(1, worker.yardLine + kickoffResult.yards));

        // Flip possession to receiving team
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
      } else {
        // After 2nd quarter (halftime), just flip possession, no kickoff
        worker.possession = worker.possession === 'home' ? 'away' : 'home';
        worker.down = 1;
        worker.distance = 10;
        worker.yardLine = 20;
      }
    }

    worker.playCount++;
    worker.lastUpdate = new Date();

    // CRITICAL FIX: Save worker state back to map so next executeLivePlay uses updated state
    this.workers.set(gameId, worker);

    // Update database
    await this.updateGameInDatabase(gameId);

    // Check if game is over after this play
    if (worker.quarter >= 4 && worker.timeRemaining <= 0) {
      await this.completeGame(gameId);
      worker.isCompleted = true;
    }

    // Format time remaining for response
    const responseMinutes = Math.floor(worker.timeRemaining / 60);
    const responseSeconds = worker.timeRemaining % 60;
    const timeRemainingStr = `${responseMinutes}:${responseSeconds.toString().padStart(2, '0')}`;

    // Format field position for display (e.g., "Own 25" or "Opp 25")
    const formatFieldPosition = (yardLine: number, possession: 'home' | 'away'): string => {
      if (possession === 'home') {
        // Home team has possession
        if (yardLine < 50) {
          // Home's own territory
          return `Own ${yardLine}`;
        } else {
          // Opponent's territory
          return `Opp ${100 - yardLine}`;
        }
      } else {
        // Away team has possession
        if (yardLine > 50) {
          // Away's own territory (from their perspective)
          return `Own ${100 - yardLine}`;
        } else {
          // Opponent's territory (home's side)
          return `Opp ${yardLine}`;
        }
      }
    };

    const fieldPosition = formatFieldPosition(worker.yardLine, worker.possession);

    // Return play result and updated game state
    return {
      play: playResponse,
      gameState: {
        homeScore: worker.homeScore,
        awayScore: worker.awayScore,
        quarter: worker.quarter,
        timeRemaining: timeRemainingStr,
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        possession: worker.possession,
        fieldPosition,
        isCompleted: worker.isCompleted,
      },
      nextDown: {
        down: worker.down,
        distance: worker.distance,
        yardLine: worker.yardLine,
        possession: worker.possession,
        fieldPosition,
      },
    };
  }
}

// Export singleton instance
export const backgroundGameSimulation = new BackgroundGameSimulationService();
