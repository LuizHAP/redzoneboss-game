import { prospectValue, type ValuedProspect } from '../prospectValue/prospectValue';

export interface BoardEntry extends ValuedProspect {
  id: string;
  rank: number;
}

export function chooseProspect<T extends BoardEntry>(
  available: readonly T[],
  needs: ReadonlyMap<string, number>
): T | null {
  let best: T | null = null;
  let bestScore = -Infinity;
  for (const entry of available) {
    const score = prospectValue(entry) + (needs.get(entry.position) ?? 0);
    const better =
      score > bestScore ||
      (score === bestScore &&
        best !== null &&
        (entry.rank < best.rank || (entry.rank === best.rank && entry.id < best.id)));
    if (better) {
      best = entry;
      bestScore = score;
    }
  }
  return best;
}
