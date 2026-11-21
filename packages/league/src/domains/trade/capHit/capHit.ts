import type { PayrollMode, TradeRosterPlayer } from '../types';

// Next season a contract that ends counts only through a pending renewal, which a trade clears.
export function capHit(player: TradeRosterPlayer, mode: PayrollMode): number {
  if (mode === 'current') return player.salary;
  return player.contractYears > 1 ? player.salary : (player.renewalSalary ?? 0);
}

export function payrollOf(players: TradeRosterPlayer[], mode: PayrollMode): number {
  return players.reduce((sum, player) => sum + capHit(player, mode), 0);
}
