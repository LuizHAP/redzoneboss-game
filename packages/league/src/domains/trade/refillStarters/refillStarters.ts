import type { TradeRosterPlayer } from '../types';

// The ids that become starters: for each starter who left, the best active non-starter at his
// position, a player who arrived in the trade only when nobody else is there.
export function refillStarters(
  after: TradeRosterPlayer[],
  leftStarters: TradeRosterPlayer[],
  receivedIds: string[]
): string[] {
  const chosen: string[] = [];
  for (const left of leftStarters) {
    const next = after
      .filter(
        (p) =>
          p.position === left.position &&
          p.status === 'active' &&
          !p.isStarter &&
          !chosen.includes(p.playerId)
      )
      .sort(
        (a, b) =>
          Number(receivedIds.includes(a.playerId)) - Number(receivedIds.includes(b.playerId)) ||
          b.overall - a.overall ||
          a.playerId.localeCompare(b.playerId)
      )[0];
    if (next !== undefined) chosen.push(next.playerId);
  }
  return chosen;
}
