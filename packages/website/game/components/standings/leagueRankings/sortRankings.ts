import type { RankingSort } from './types';

import type { RankedTeam } from '@game/server/data/standings/types';

function compare(a: RankedTeam, b: RankedTeam, column: RankingSort['column']): number {
  switch (column) {
    case 'rank':
      return a.rank - b.rank;
    case 'wins':
      return b.wins - a.wins;
    case 'pct':
      return parseFloat(b.winPercentage) - parseFloat(a.winPercentage);
    case 'pf':
      return b.pointsFor - a.pointsFor;
    case 'pa':
      return a.pointsAgainst - b.pointsAgainst;
    case 'diff':
      return b.pointDifferential - a.pointDifferential;
  }
}

export function sortRankings(
  rankings: RankedTeam[],
  conference: 'AFC' | 'NFC' | null,
  sort: RankingSort
): RankedTeam[] {
  const shown = conference ? rankings.filter((team) => team.conference === conference) : rankings;
  return [...shown].sort((a, b) => {
    const order = compare(a, b, sort.column);
    return sort.direction === 'asc' ? order : -order;
  });
}
