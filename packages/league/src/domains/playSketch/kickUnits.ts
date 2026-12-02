import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { best } from './fieldStarters';
import type { KickPlaced, KickSlot } from './types';

export class UnfilledRoleError extends Error {}

export function required<T>(value: T | undefined, role: string): T {
  if (value === undefined) throw new UnfilledRoleError(`no player for ${role}`);
  return value;
}

const byRating = (a: SimulationPlayer, b: SimulationPlayer) =>
  b.overallRating - a.overallRating || a.id.localeCompare(b.id);

export function fillUnit(
  roster: SimulationTeamRoster,
  slots: KickSlot[],
  fixed: Record<string, SimulationPlayer>
): KickPlaced[] {
  const used = new Set(Object.values(fixed).map((p) => p.id));
  return slots.map((slot) => {
    const set = fixed[slot.role];
    const left = roster.players.filter((p) => !used.has(p.id));
    const player = required(
      set ??
        best(
          left.filter((p) => !p.injury),
          slot.prefer
        ) ??
        [...left].sort((a, b) => Number(!!a.injury) - Number(!!b.injury) || byRating(a, b))[0],
      slot.role
    );
    used.add(player.id);
    return { role: slot.role, player, x: slot.x, y: slot.y };
  });
}
