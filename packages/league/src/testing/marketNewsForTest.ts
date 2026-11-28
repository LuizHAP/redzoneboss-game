import type {
  MarketPlayerFact,
  MarketTeam,
  RenewalMove,
  SigningMove,
} from '../domains/news/marketNews/types';

const NAMES: Record<string, [string, string]> = {
  kc: ['Kansas City', 'Chiefs'],
  gb: ['Green Bay', 'Packers'],
};

export function teamsForTest(ids: string[]): Map<string, MarketTeam> {
  return new Map(
    ids.map((id) => {
      const [city, name] = NAMES[id] ?? [`${id.toUpperCase()} City`, `T${id.toUpperCase()}`];
      return [id, { id, city, name }];
    })
  );
}

export function factForTest(
  fact: Partial<MarketPlayerFact> & Pick<MarketPlayerFact, 'playerId'>
): MarketPlayerFact {
  return { name: `Player ${fact.playerId}`, position: 'WR', overall: 80, ...fact };
}

export function moveForTest(
  move: Partial<SigningMove> & Pick<SigningMove, 'playerId'>
): SigningMove {
  return { teamId: 'gb', position: 'WR', overall: 85, years: 3, squad: 'active', ...move };
}

export function renewalForTest(
  move: Partial<RenewalMove> & Pick<RenewalMove, 'playerId'>
): RenewalMove {
  return {
    teamId: 'gb',
    position: 'WR',
    ratingAfter: 90,
    years: 3,
    isStarter: true,
    retires: false,
    contractYears: 1,
    ...move,
  };
}
