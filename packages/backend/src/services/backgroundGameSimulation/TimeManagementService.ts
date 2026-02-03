/**
 * Time Management Service - Handles simulation timing and speed control
 */

import type { SimulationSpeed } from './types';

export class TimeManagementService {
  private lastTimestamps: Map<string, Date> = new Map();

  calculateInterval(speed: SimulationSpeed): number {
    const intervals: Record<SimulationSpeed, number> = {
      instant: 0,
      fast: 500,
      normal: 2000,
      slow: 5000,
    };
    return intervals[speed];
  }

  updateLastTimestamp(gameId: string): Date {
    const now = new Date();
    this.lastTimestamps.set(gameId, now);
    return now;
  }

  getElapsedTime(gameId: string): number {
    const last = this.lastTimestamps.get(gameId);
    if (!last) return 0;
    return Date.now() - last.getTime();
  }

  shouldUpdateGame(gameId: string, speed: SimulationSpeed): boolean {
    const elapsed = this.getElapsedTime(gameId);
    const interval = this.calculateInterval(speed);
    return elapsed >= interval;
  }

  clearTimestamp(gameId: string): void {
    this.lastTimestamps.delete(gameId);
  }

  clearAllTimestamps(): void {
    this.lastTimestamps.clear();
  }
}
