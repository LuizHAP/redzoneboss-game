import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { best } from './fieldStarters';
import { required } from './kickUnits';

export type KickRole = 'k' | 'p' | 'ls' | 'kr' | 'pr';

const FITS: Record<KickRole, string[]> = {
  k: ['K', 'P'],
  p: ['P', 'K'],
  ls: ['C', 'OG', 'TE'],
  kr: ['WR', 'CB', 'RB', 'S'],
  pr: ['WR', 'CB', 'RB', 'S'],
};
const HOLDER_FITS = ['P', 'QB', 'WR'];

const healthy = (roster: SimulationTeamRoster) => roster.players.filter((p) => !p.injury);

/** The credited player, else the depth chart's starter, else the best fit still healthy. */
export function kickPlayer(
  roster: SimulationTeamRoster,
  role: KickRole,
  creditedId?: string
): SimulationPlayer | undefined {
  const byId = new Map(roster.players.map((p) => [p.id, p]));
  const starterId = roster.starters.specialTeams[role];
  const named =
    (creditedId === undefined ? undefined : byId.get(creditedId)) ??
    (starterId === undefined ? undefined : byId.get(starterId));
  if (named) return named;
  const pool = healthy(roster);
  return (
    best(pool, FITS[role]) ??
    [...pool].sort((a, b) => b.overallRating - a.overallRating || a.id.localeCompare(b.id))[0]
  );
}

/** The three a place kick starts from: the snapper, the holder (the punter) and the kicker. */
export function kickCast(roster: SimulationTeamRoster, kickerId?: string) {
  const kicker = required(kickPlayer(roster, 'k', kickerId), 'k');
  const snapper = required(kickPlayer(roster, 'ls'), 'ls');
  const punter = kickPlayer(roster, 'p');
  const holder =
    punter && punter.id !== kicker.id && punter.id !== snapper.id
      ? punter
      : required(
          best(
            healthy(roster).filter((p) => p.id !== kicker.id && p.id !== snapper.id),
            HOLDER_FITS
          ),
          'h'
        );
  return { kicker, snapper, holder };
}
