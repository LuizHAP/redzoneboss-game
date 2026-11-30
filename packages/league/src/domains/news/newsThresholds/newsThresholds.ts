import type { PerformanceStat } from '../types';

export const BLOWOUT_MARGIN = 28;
export const BLOWOUT_TOP_STORY_MARGIN = 35;
export const UPSET_RATE_GAP = 0.35;
export const UPSET_TOP_STORY_GAP = 0.5;
export const UPSET_MIN_GAMES = 4;
export const CLOSE_FINISH_MARGIN = 1;
export const MAX_NEWS_PER_WEEK = 12;
// Decided unattended: injuries never crowd the feed
export const MAX_INJURY_NEWS_PER_WEEK = 4;
export const MIN_STORY_WEEKS = 4;

export const PERFORMANCE_THRESHOLDS: Record<PerformanceStat, number> = {
  passingYards: 400,
  rushingYards: 150,
  receivingYards: 170,
  touchdowns: 4,
};
