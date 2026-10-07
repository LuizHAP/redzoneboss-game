/**
 * Worker Orchestration Service - Manages parallel game workers
 */

import type { GameStateService } from './gameStateService';
import { InFlightPlays } from './inFlightPlays';
import type { PlayExecutionService } from './playExecutionService';
import type { BackgroundGameWorker, BackgroundGameStatus, SimulationSpeed } from './types';
import { createWorker, getIntervalForSpeed } from './workerUtils';

import type { IGameRepository } from '@/repositories/game/iGameRepository';

type PlayCallback = (gameId: string) => Promise<void>;

// These run inside timers: a rejection left unhandled there takes the whole backend down.
function logPlayFailure(gameId: string, error: unknown): void {
  console.error(`[WorkerOrchestrationService] Background play failed for game ${gameId}:`, error);
}

export class WorkerOrchestrationService {
  private workers: Map<string, BackgroundGameWorker> = new Map();
  private weekSims: Map<number, Set<string>> = new Map();
  private inFlight = new InFlightPlays();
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

    if (games.length === 0) return;
    if (this.weekSims.has(week) === false) this.weekSims.set(week, new Set());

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
      w.intervalId = null;
    }
  }

  resumeGame(id: string, speed: SimulationSpeed): void {
    const w = this.workers.get(id);
    if (w === undefined || w === null || w.intervalId !== null || w.isCompleted) return;
    w.intervalId = setInterval(() => this.tick(id), getIntervalForSpeed(speed));
  }

  async stopWeekSimulation(week: number): Promise<void> {
    const ids = [...(this.weekSims.get(week) ?? [])];
    ids.forEach((id) => this.stopGame(id));
    this.weekSims.delete(week);
    await this.inFlight.settle(ids);
  }

  async stopAll(): Promise<void> {
    const ids = [...this.workers.keys()];
    ids.forEach((id) => this.stopGame(id));
    await this.inFlight.settle(ids);
  }

  getGameStatus(id: string): BackgroundGameStatus | null {
    const w = this.workers.get(id);
    if (w === undefined || w === null) return null;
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
      ...(w.lastPlayDescription !== undefined && w.lastPlayDescription !== ''
        ? { lastPlayDescription: w.lastPlayDescription }
        : {}),
      ...(w.lastScoringTeam !== undefined && { lastScoringTeam: w.lastScoringTeam }),
    };
  }

  getWorker(id: string): BackgroundGameWorker | undefined {
    return this.workers.get(id);
  }

  setWorker(id: string, w: BackgroundGameWorker): void {
    this.workers.set(id, w);
  }

  getWeekGameIds(week: number): Set<string> | undefined {
    return this.weekSims.get(week);
  }

  getAllWorkers(): Map<string, BackgroundGameWorker> {
    return this.workers;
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

    const interval = getIntervalForSpeed(speed);
    const worker = createWorker(id, homeId, awayId, seasonId, week);

    worker.intervalId = setInterval(() => this.tick(id), interval);

    this.workers.set(id, worker);
  }

  private tick(id: string): void {
    if (this.inFlight.has(id)) return;
    if (this.playCb === undefined) {
      console.error(`[WorkerOrchestrationService] No play callback set for game ${id}!`);
      return;
    }
    this.inFlight.track(
      id,
      this.playCb(id).catch((e: unknown) => logPlayFailure(id, e))
    );
  }

  private stopGame(id: string): void {
    const w = this.workers.get(id);
    if (!w) return;
    if (w.intervalId) clearInterval(w.intervalId);
    this.workers.delete(id);
  }
}
