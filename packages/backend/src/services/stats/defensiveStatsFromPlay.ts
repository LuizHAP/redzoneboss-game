export interface DefensiveStatLine {
  tackles: number;
  sacks: number;
  interceptions: number;
  forcedFumbles: number;
}

/**
 * What the defender credited on a play earns: the tackle that ended it, or the sack or
 * interception it turned on. A fumble counts as the tackle and the forced fumble, a strip-sack as
 * the sack and the forced fumble.
 */
export function defensiveStatsFromPlay(result: string, stripSack = false): DefensiveStatLine {
  if (stripSack) return { tackles: 0, sacks: 1, interceptions: 0, forcedFumbles: 1 };
  switch (result) {
    case 'sack':
      return { tackles: 0, sacks: 1, interceptions: 0, forcedFumbles: 0 };
    case 'interception':
      return { tackles: 0, sacks: 0, interceptions: 1, forcedFumbles: 0 };
    case 'fumble':
    case 'fumble_lost':
      return { tackles: 1, sacks: 0, interceptions: 0, forcedFumbles: 1 };
    default:
      return { tackles: 1, sacks: 0, interceptions: 0, forcedFumbles: 0 };
  }
}
