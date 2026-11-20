import type { CapContract, FreeAgentRow, MarketPage } from '@endzone/shared/types/market';

export function makeContract(overrides: Partial<CapContract> = {}): CapContract {
  return {
    playerId: 'p1',
    name: 'Tyrod Taylor',
    position: 'QB',
    overall: 75,
    age: 37,
    salary: 2_850_000,
    yearsLeft: 1,
    ...overrides,
  };
}

export function makeFreeAgent(overrides: Partial<FreeAgentRow> = {}): FreeAgentRow {
  return {
    playerId: 'fa1',
    name: 'Darius Webb',
    position: 'WR',
    overall: 82,
    age: 28,
    askSalary: 9_400_000,
    askYears: 3,
    unsignedWeeks: 0,
    ...overrides,
  };
}

export function makeMarketPage(overrides: Partial<MarketPage> = {}): MarketPage {
  return {
    window: 'open',
    cap: {
      payroll: 276_800_000,
      cap: 301_100_000,
      floor: 253_050_000,
      space: 24_300_000,
      belowFloorBy: null,
      expiring: [
        makeContract(),
        makeContract({
          playerId: 'p2',
          name: 'Pierre Strong',
          position: 'RB',
          overall: 79,
          age: 27,
          salary: 250_000,
        }),
      ],
      topSalaries: [
        makeContract({
          playerId: 'p3',
          name: 'Jordan Love',
          overall: 85,
          age: 27,
          salary: 36_120_000,
          yearsLeft: 2,
        }),
      ],
    },
    freeAgents: [
      makeFreeAgent(),
      makeFreeAgent({
        playerId: 'fa2',
        name: 'Marcus Hollins',
        position: 'CB',
        overall: 80,
        age: 26,
        askSalary: 8_100_000,
        askYears: 4,
      }),
    ],
    filters: { position: null, minOverall: 0, maxAge: null, view: 'all' },
    needs: [],
    weekOne: null,
    ...overrides,
  };
}
