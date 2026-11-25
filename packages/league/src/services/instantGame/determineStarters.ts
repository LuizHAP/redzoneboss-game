import type {
  DefensiveStarters,
  OffensiveStarters,
  SimulationPlayer,
  SpecialTeamsStarters,
} from '@endzone/shared/types/simulation';

/**
 * Determines starters from the player roster
 */
export function determineStarters(playerList: SimulationPlayer[]): {
  offense: OffensiveStarters;
  defense: DefensiveStarters;
  specialTeams: SpecialTeamsStarters;
} {
  // Helper to find best player at position(s)
  const findBest = (positions: string[]): string => {
    const candidates = playerList
      .filter((p) => positions.includes(p.position))
      .sort((a, b) => b.overallRating - a.overallRating);
    return candidates[0]?.id ?? '';
  };

  // Helper to find second best at position(s)
  const findSecondBest = (positions: string[], excludeIds: string[]): string | undefined => {
    const candidates = playerList
      .filter((p) => positions.includes(p.position) && !excludeIds.includes(p.id))
      .sort((a, b) => b.overallRating - a.overallRating);
    return candidates[0]?.id;
  };

  const wr1 = findBest(['WR']);
  const wr2 = findSecondBest(['WR'], [wr1]);
  const wr3 = findSecondBest(['WR'], [wr1, wr2 ?? '']) ?? (wr1 === '' ? undefined : wr1);

  const de1 = findBest(['DE']);
  const de2 = findSecondBest(['DE'], [de1]);

  const dt1 = findBest(['DT', 'NT']);
  const dt2 = findSecondBest(['DT', 'NT'], [dt1]);

  const olb1 = findBest(['OLB']);
  const olb2 = findSecondBest(['OLB'], [olb1]);

  const cb1 = findBest(['CB']);
  const cb2 = findSecondBest(['CB'], [cb1]);

  const bestOverall =
    [...playerList].sort((a, b) => b.overallRating - a.overallRating)[0]?.id ?? '';
  // The punter kicks when there is no kicker, and the reverse: an NFL emergency kicker.
  const k = findBest(['K']) || findBest(['P']) || bestOverall;
  const p = findBest(['P']) || findBest(['K']) || bestOverall;

  const rb2 = findSecondBest(['RB', 'FB'], [findBest(['RB', 'FB'])]);
  return {
    offense: {
      qb: findBest(['QB']),
      rb1: findBest(['RB', 'FB']),
      ...(rb2 !== undefined ? { rb2 } : {}),
      wr1,
      wr2: wr2 ?? wr1,
      ...(wr3 !== undefined ? { wr3 } : {}),
      te: findBest(['TE']),
      lt: findBest(['LT']),
      lg: findBest(['LG']),
      c: findBest(['C']),
      rg: findBest(['RG']),
      rt: findBest(['RT']),
    },
    defense: {
      de1,
      de2: de2 ?? de1,
      dt1,
      ...(dt2 !== undefined ? { dt2 } : {}),
      olb1,
      ...(olb2 !== undefined ? { olb2 } : {}),
      mlb: findBest(['MLB', 'ILB']),
      cb1,
      cb2: cb2 ?? cb1,
      fs: findBest(['FS']),
      ss: findBest(['SS']),
    },
    specialTeams: {
      k,
      p,
      ls: findBest(['LS']),
    },
  };
}
