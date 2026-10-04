import { defensiveStatsFromPlay } from './defensiveStatsFromPlay';
import { initializePlayerStats } from './statsCalculators';

import type { NewPlayerStats, Play } from '@/db/schema/schema';

export function updateDefenderStatsFromPlay(
  statsMap: Map<string, Omit<NewPlayerStats, 'seasonId'>>,
  defenderId: string,
  play: Play
): void {
  if (!statsMap.has(defenderId)) {
    statsMap.set(defenderId, initializePlayerStats(defenderId));
  }

  const stats = statsMap.get(defenderId)!;
  const credit = defensiveStatsFromPlay(play.result);
  stats.tackles = (stats.tackles ?? 0) + credit.tackles;
  stats.sacks = (stats.sacks ?? 0) + credit.sacks;
  stats.defensiveInterceptions = (stats.defensiveInterceptions ?? 0) + credit.interceptions;
  stats.forcedFumbles = (stats.forcedFumbles ?? 0) + credit.forcedFumbles;
}
