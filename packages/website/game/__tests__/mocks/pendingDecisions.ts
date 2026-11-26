import type { DraftBlockData } from '@endzone/shared/types/draft';
import type { RenewalsBlock } from '@endzone/shared/types/renewal';
import type { TradeProposalsBlock } from '@endzone/shared/types/trade';

export function makeDraftBlock(overrides: Partial<DraftBlockData> = {}): DraftBlockData {
  return {
    state: 'waiting',
    currentOverall: 1,
    currentSlot: { overall: 1, round: 1, pickInRound: 1 },
    nextCoachSlot: { overall: 14, round: 1, pickInRound: 14 },
    totalPicks: 224,
    classSize: 262,
    coachPickCount: 7,
    coachPicksLeft: 7,
    rookiesSigned: 0,
    rookiePayroll: 0,
    topPick: null,
    rosterOver: null,
    ...overrides,
  };
}

export function makeTradeProposals(
  overrides: Partial<TradeProposalsBlock> = {}
): TradeProposalsBlock {
  return {
    count: 2,
    window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 2 },
    proposals: [
      {
        proposalId: 'a',
        teamName: 'Atlanta Falcons',
        receive: { name: 'Kyle Pitts', position: 'TE', overall: 91 },
        give: { name: 'Jacob Parrish', position: 'CB', overall: 90 },
        expiresAfterWeek: 7,
      },
      {
        proposalId: 'b',
        teamName: 'New Orleans Saints',
        receive: { name: 'Donte Jackson', position: 'CB', overall: 77 },
        give: { name: 'Bucky Irving', position: 'RB', overall: 82 },
        expiresAfterWeek: 6,
      },
    ],
    ...overrides,
  };
}

export function makeRenewalsBlock(overrides: Partial<RenewalsBlock> = {}): RenewalsBlock {
  return {
    window: 'open',
    total: 8,
    renewed: 5,
    space: 12_000_000,
    leaving: 3,
    leavingPlayers: [],
    topLeaving: {
      name: 'Marcus Bell',
      position: 'WR',
      overall: 84,
      askSalary: 9_000_000,
      askYears: 3,
    },
    ...overrides,
  };
}
