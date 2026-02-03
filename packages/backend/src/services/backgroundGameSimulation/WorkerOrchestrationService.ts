/**
 * Worker Orchestration Service - Manages parallel game workers
 */

import type { GameStateService } from './GameStateService';
import type { PlayExecutionService } from './PlayExecutionService';
import type {
  BackgroundGameWorker,
  BackgroundGameStatus,
  SimulationSpeed,
  TeamGameStats,
} from './types';

import type { IGameRepository } from '@/repositories/game/IGameRepository';

type PlayCallback = (gameId: string) => Promise<void>;

export class WorkerOrchestrationService {
  private workers: Map<string, BackgroundGameWorker> = new Map();
  private weekSims: Map<number, Set<string>> = new Map();
  private playCb?: PlayCallback;

  constructor(
    private gameRepo: IGameRepository,
    _gameStateSvc: GameStateService,
    _playExecSvc: PlayExecutionService
  ) {}

  setPlayCallback(cb: PlayCallback): void {
    this.playCb = cb;
  }

  async startWeekSimulation(
    week: number,
    seasonId: string,
    excludeId: string,
    speed: SimulationSpeed = 'normal'
  ): Promise<void> {
    const games = (await this.gameRepo.findByWeek(week, seasonId)).filter(
      (g) => g.id !== excludeId && g.status === 'scheduled'
    );
    if (!games.length) return;
    if (!this.weekSims.has(week)) this.weekSims.set(week, new Set());

    await Promise.all(
      games.map(async (g) => {
        try {
          await this.startGame(g.id, g.homeTeamId, g.awayTeamId, seasonId, week, speed);
          this.weekSims.get(week)?.add(g.id);
        } catch (e) {
          console.error(`Failed to start ${g.id}:`, e);
        }
      })
    );
  }

  pauseGame(id: string): void {
    const w = this.workers.get(id);
    if (w?.intervalId) {
      clearInterval(w.intervalId);
      w.intervalId = null as unknown as NodeJS.Timeout;
    }
  }

  resumeGame(id: string, speed: SimulationSpeed): void {
    const w = this.workers.get(id);
    if (!w || w.intervalId || w.isCompleted) return;
    w.intervalId = setInterval(() => {
      if (this.playCb) void this.playCb(id);
    }, this.getInterval(speed));
  }

  stopWeekSimulation(week: number): void {
    this.weekSims.get(week)?.forEach((id) => this.stopGame(id));
    this.weekSims.delete(week);
  }

  getGameStatus(id: string): BackgroundGameStatus | null {
    const w = this.workers.get(id);
    if (!w) return null;
    const mins = Math.floor(w.timeRemaining / 60);
    const secs = w.timeRemaining % 60;
    return {
      gameId: w.gameId,
      homeTeamId: w.homeTeamId,
      awayTeamId: w.awayTeamId,
      homeScore: w.homeScore,
      awayScore: w.awayScore,
      quarter: w.quarter,
      timeRemaining: `${mins}:${secs.toString().padStart(2, '0')}`,
      status: w.isCompleted ? 'completed' : 'in_progress',
      ...(w.lastPlayDescription && { lastPlayDescription: w.lastPlayDescription }),
      ...(w.lastScoringTeam && { lastScoringTeam: w.lastScoringTeam }),
    };
  }

  getWorker(id: string): BackgroundGameWorker | undefined {
    return this.workers.get(id);
  }
  setWorker(id: string, w: BackgroundGameWorker): void {
    this.workers.set(id, w);
  }
  deleteWorker(id: string): void {
    this.workers.delete(id);
  }
  getActiveWorkerCount(): number {
    return this.workers.size;
  }

  pauseWeekSimulation(week: number): void {
    this.weekSims.get(week)?.forEach((id) => this.pauseGame(id));
  }

  resumeWeekSimulation(week: number, speed: SimulationSpeed = 'normal'): void {
    this.weekSims.get(week)?.forEach((id) => this.resumeGame(id, speed));
  }

  private async startGame(
    id: string,
    homeId: string,
    awayId: string,
    seasonId: string,
    week: number,
    speed: SimulationSpeed
  ): Promise<void> {
    if (this.workers.has(id)) return;
    const interval = this.getInterval(speed);
    const possession = Math.random() < 0.5 ? 'home' : 'away';
    const worker: BackgroundGameWorker = {
      gameId: id,
      intervalId: null as unknown as NodeJS.Timeout,
      homeTeamId: homeId,
      awayTeamId: awayId,
      seasonId,
      week,
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 900,
      down: 1,
      distance: 10,
      yardLine: possession === 'away' ? 80 : 20,
      possession,
      isCompleted: false,
      playCount: 0,
      lastUpdate: new Date(),
      playersWithStats: new Set<string>(),
      playerNames: new Map(),
      homeStats: this.mkStats(),
      awayStats: this.mkStats(),
    };
    worker.intervalId = setInterval(() => {
      if (this.playCb) void this.playCb(id);
    }, interval);
    this.workers.set(id, worker);
  }

  private stopGame(id: string): void {
    const w = this.workers.get(id);
    if (!w) return;
    clearInterval(w.intervalId);
    this.workers.delete(id);
  }

  private getInterval(speed: SimulationSpeed): number {
    return { instant: 0, fast: 500, normal: 2000, slow: 4000 }[speed] ?? 2000;
  }

  private mkStats(): TeamGameStats {
    return {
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
    };
  }
}
