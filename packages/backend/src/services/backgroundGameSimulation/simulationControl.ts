import type { SimulationSpeed } from './types';

export function getPlayInterval(speed: SimulationSpeed): number {
  const intervals: Record<SimulationSpeed, number> = {
    instant: 0,
    fast: 500,
    normal: 2000,
    slow: 4000,
  };
  return intervals[speed];
}

export function formatTimeRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export function formatPossessionTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
