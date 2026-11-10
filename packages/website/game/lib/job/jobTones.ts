import type { JobGoalPosition, JobStatus } from '@endzone/shared/types/job';

import type { JobTone } from './types';

export const STATUS_TONES: Record<JobStatus, JobTone> = {
  secure: 'good',
  stable: 'good',
  pressure: 'mid',
  hot_seat: 'bad',
};

export const POSITION_TONES: Record<JobGoalPosition, JobTone> = {
  ahead: 'good',
  on_track: 'neutral',
  behind: 'bad',
};

export const PILL_CLASS: Record<JobTone, string> = {
  good: 'bg-green-500/15 text-green-500',
  mid: 'bg-amber-500/15 text-amber-500',
  bad: 'bg-red-500/15 text-red-500',
  neutral: 'bg-muted text-foreground',
};

export const TEXT_CLASS: Record<JobTone, string> = {
  good: 'text-green-500',
  mid: 'text-amber-500',
  bad: 'text-red-500',
  neutral: 'text-muted-foreground',
};

export const BAR_CLASS: Record<JobTone, string> = {
  good: 'bg-green-500',
  mid: 'bg-amber-500',
  bad: 'bg-red-500',
  neutral: 'bg-muted-foreground',
};

export function meterTone(value: number): JobTone {
  if (value >= 50) return 'good';
  return value >= 35 ? 'mid' : 'bad';
}

export function deltaTone(delta: number): JobTone {
  if (delta > 0) return 'good';
  return delta < 0 ? 'bad' : 'neutral';
}

export function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`;
}
