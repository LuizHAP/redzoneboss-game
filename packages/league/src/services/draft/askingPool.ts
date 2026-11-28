import { askingContract } from '../../domains/market/askingContract/askingContract';
import type { PoolPlayer } from '../../domains/market/planAiSignings/planAiSignings';
import type { MarketPlayer } from '../../repositories/market/marketRows';

export function askingPool(free: MarketPlayer[], minimumSalary: number): PoolPlayer[] {
  return free.map((player) => {
    const ask = askingContract({
      position: player.position,
      overall: player.overall,
      age: player.age,
      unsignedWeeks: player.unsignedWeeks,
      minimumSalary,
    });
    return {
      playerId: player.playerId,
      position: player.position,
      overall: player.overall,
      askSalary: ask.salary,
      askYears: ask.years,
    };
  });
}
