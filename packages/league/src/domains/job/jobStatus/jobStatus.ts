import type { JobGoalPosition, JobStatus, JobTrust } from '@endzone/shared/types/job';

import { JOB_WEIGHTS, STATUS_FROM } from '../jobThresholds/jobThresholds';

export function jobScore(trust: JobTrust): number {
  return Math.round(
    trust.owner * JOB_WEIGHTS.owner +
      trust.fans * JOB_WEIGHTS.fans +
      trust.lockerRoom * JOB_WEIGHTS.lockerRoom
  );
}

export function jobStatus(score: number): JobStatus {
  if (score >= STATUS_FROM.SECURE) return 'secure';
  if (score >= STATUS_FROM.STABLE) return 'stable';
  if (score >= STATUS_FROM.PRESSURE) return 'pressure';
  return 'hot_seat';
}

export function goalPosition(wins: number, expectedWins: number): JobGoalPosition {
  const gap = wins - expectedWins;
  if (gap >= 1) return 'ahead';
  return gap <= -1 ? 'behind' : 'on_track';
}

export function clampTrust(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}
