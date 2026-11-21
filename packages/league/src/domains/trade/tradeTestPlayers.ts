import type { TradeRosterPlayer } from './types';

const BASE_POSITIONS = ['QB', 'K', 'P'];

export function tradePlayer(
  playerId: string,
  overrides: Partial<TradeRosterPlayer> = {}
): TradeRosterPlayer {
  return {
    playerId,
    position: 'WR',
    overall: 70,
    age: 27,
    status: 'active',
    salary: 1_000_000,
    contractYears: 2,
    renewalSalary: null,
    isStarter: false,
    ...overrides,
  };
}

// A legal roster: a QB, a K and a P, then filler to the given active and practice squad counts.
export function tradeRoster(
  prefix: string,
  active: number,
  practiceSquad = 0,
  salary = 1_000_000
): TradeRosterPlayer[] {
  const players: TradeRosterPlayer[] = [];
  for (let i = 0; i < active; i += 1) {
    players.push(
      tradePlayer(`${prefix}-a${i}`, { position: BASE_POSITIONS[i] ?? 'LB', overall: 60, salary })
    );
  }
  for (let i = 0; i < practiceSquad; i += 1) {
    players.push(
      tradePlayer(`${prefix}-p${i}`, {
        position: 'LB',
        overall: 55,
        status: 'practice_squad',
        salary,
      })
    );
  }
  return players;
}
