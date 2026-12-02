import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { MAX_X as END_LINE, MIDDLE } from './sketchConstants';
import type { Placed, Slot } from './types';

/** The positions a slot takes, best first, when its starter is missing. */
const SLOT_POSITIONS: Record<string, string[]> = {
  qb: ['QB'],
  rb1: ['RB', 'HB', 'FB'],
  rb2: ['FB', 'RB', 'HB', 'TE'],
  wr1: ['WR'],
  wr2: ['WR'],
  wr3: ['WR', 'TE'],
  te: ['TE', 'WR'],
  lt: ['LT', 'OT', 'T', 'RT'],
  lg: ['LG', 'OG', 'G', 'RG', 'C'],
  c: ['C', 'OG', 'G', 'LG', 'RG'],
  rg: ['RG', 'OG', 'G', 'LG', 'C'],
  rt: ['RT', 'OT', 'T', 'LT'],
  de1: ['DE', 'OLB', 'DT'],
  de2: ['DE', 'OLB', 'DT'],
  dt1: ['DT', 'NT', 'DE'],
  dt2: ['DT', 'NT', 'DE'],
  olb1: ['OLB', 'LB', 'ILB', 'MLB'],
  olb2: ['OLB', 'LB', 'ILB', 'MLB'],
  mlb: ['MLB', 'ILB', 'LB', 'OLB'],
  nb: ['CB', 'S', 'SS', 'FS'],
  cb1: ['CB'],
  cb2: ['CB'],
  fs: ['FS', 'S', 'SS', 'CB'],
  ss: ['SS', 'S', 'FS', 'CB'],
};

function starterOf(roster: SimulationTeamRoster, role: string): string | undefined {
  const starters = { ...roster.starters.offense, ...roster.starters.defense } as Record<
    string,
    string | undefined
  >;
  return starters[role];
}

export function best(
  players: SimulationPlayer[],
  positions: string[]
): SimulationPlayer | undefined {
  for (const position of positions) {
    const found = players
      .filter((p) => p.position === position)
      .sort((a, b) => b.overallRating - a.overallRating || a.id.localeCompare(b.id))[0];
    if (found) return found;
  }
  return undefined;
}

/**
 * The players in each slot: the starters, a missing one replaced by the best at a fitting position,
 * and every player the play credits put on the field in the place of a starter at his position.
 */
export function placePlayers(
  roster: SimulationTeamRoster,
  slots: Slot[],
  los: number,
  mustPlay: string[]
): Placed[] {
  const byId = new Map(roster.players.map((p) => [p.id, p]));
  const used = new Set<string>();
  // Every starter takes his slot before an empty slot looks for someone at the position.
  const starters = slots.map((slot) => {
    const id = starterOf(roster, slot.role);
    const starter = id === undefined ? undefined : byId.get(id);
    if (!starter || used.has(starter.id)) return undefined;
    used.add(starter.id);
    return starter;
  });
  const chosen = slots.map((slot, i) => {
    const pick =
      starters[i] ??
      best(
        roster.players.filter((p) => !used.has(p.id)),
        SLOT_POSITIONS[slot.role] ?? []
      ) ??
      roster.players.find((p) => !used.has(p.id))!;
    used.add(pick.id);
    return { slot, player: pick };
  });
  for (const id of mustPlay) {
    const player = byId.get(id);
    if (!player || used.has(id)) continue;
    const index = chosen.findIndex((c) =>
      (SLOT_POSITIONS[c.slot.role] ?? []).includes(player.position)
    );
    const at = index >= 0 ? index : chosen.findIndex((c) => !mustPlay.includes(c.player.id));
    if (at < 0) continue;
    used.delete(chosen[at]!.player.id);
    chosen[at] = { slot: chosen[at]!.slot, player };
    used.add(id);
  }
  const deepest = Math.max(...slots.map((slot) => slot.dx));
  const room = END_LINE - los - 1;
  const depth = deepest > 0 && deepest > room ? Math.max(0, room) / deepest : 1;
  return chosen.map(({ slot, player }) => ({
    slot,
    player,
    x: los + (slot.dx > 0 ? slot.dx * depth : slot.dx),
    y: MIDDLE + slot.dy,
  }));
}
