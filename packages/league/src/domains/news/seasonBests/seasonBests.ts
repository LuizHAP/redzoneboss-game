import { PERFORMANCE_STATS, type PerformanceStat, type SeasonBests } from '../types';

export function noBests(): SeasonBests {
  return { passingYards: 0, rushingYards: 0, receivingYards: 0, touchdowns: 0 };
}

export function performanceSubject(
  gameId: string,
  playerId: string,
  stat: PerformanceStat,
  value: number
): string {
  return `${gameId}:${playerId}:${stat}:${value}`;
}

// Performance and record items carry their number in the dedupe key
// (`<seasonId>:<week>:<type>:<gameId>:<playerId>:<stat>:<value>`): it is the one record of past
// lines that outlives the plays a career deletes.
export function seasonBestsBefore(dedupeKeys: string[], week: number): SeasonBests {
  const bests = noBests();
  for (const key of dedupeKeys) {
    const parts = key.split(':');
    const stat = parts[parts.length - 2] as PerformanceStat;
    const value = Number(parts[parts.length - 1]);
    if (Number(parts[1]) >= week || !PERFORMANCE_STATS.includes(stat) || Number.isNaN(value)) {
      continue;
    }
    bests[stat] = Math.max(bests[stat], value);
  }
  return bests;
}
