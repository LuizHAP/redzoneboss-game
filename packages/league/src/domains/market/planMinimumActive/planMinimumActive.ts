import { positionsByNeed } from './positionsByNeed';
import type { Filling, MinimumActivePlan, MinimumActiveTeam } from './types';
import { MINIMUM_ACTIVE } from '../marketThresholds/marketThresholds';
import type { PoolPlayer } from '../planAiSignings/planAiSignings';

const byOverall = (
  a: { overall: number; playerId: string },
  b: { overall: number; playerId: string }
) => b.overall - a.overall || a.playerId.localeCompare(b.playerId);

function pickFor(
  team: Filling,
  byPosition: Map<string, PoolPlayer[]>,
  minimumSalary: number,
  minimumActive: number
): PoolPlayer | undefined {
  const order = positionsByNeed(team.active, [...byPosition.keys()]);
  const best = (fits: (player: PoolPlayer) => boolean) => {
    for (const position of order) {
      const pick = byPosition.get(position)?.find(fits);
      if (pick !== undefined) return pick;
    }
    return undefined;
  };
  const reserve = (minimumActive - team.active.length - 1) * minimumSalary;
  return (
    best((player) => player.askSalary <= team.space - reserve) ??
    // Past the cap the AI may still reach the minimum, but only at the cheapest price the league allows.
    best((player) => player.askSalary <= minimumSalary) ??
    best((player) => player.askSalary <= team.space)
  );
}

export function planMinimumActive(
  teams: MinimumActiveTeam[],
  pool: PoolPlayer[],
  minimumSalary: number,
  minimumActive: number = MINIMUM_ACTIVE
): MinimumActivePlan {
  const plan: MinimumActivePlan = { promotions: [], signings: [] };
  const byPosition = new Map<string, PoolPlayer[]>();
  for (const player of [...pool].sort(byOverall)) {
    const atPosition = byPosition.get(player.position) ?? [];
    atPosition.push(player);
    byPosition.set(player.position, atPosition);
  }
  let short: Filling[] = [...teams]
    .sort((a, b) => a.teamId.localeCompare(b.teamId))
    .map((team) => {
      const active = team.roster.filter((entry) => entry.squad === 'active');
      const practice = team.roster
        .filter((entry) => entry.squad === 'practice_squad')
        .sort(byOverall);
      for (const promoted of practice.slice(0, Math.max(0, minimumActive - active.length))) {
        active.push({ ...promoted, squad: 'active' });
        plan.promotions.push({ teamId: team.teamId, playerId: promoted.playerId });
      }
      return { teamId: team.teamId, space: team.space, active };
    })
    .filter((team) => team.active.length < minimumActive);

  while (short.length > 0) {
    const stuck = new Set<Filling>();
    for (const team of short) {
      const pick = pickFor(team, byPosition, minimumSalary, minimumActive);
      if (pick === undefined) {
        stuck.add(team);
        continue;
      }
      const left = byPosition.get(pick.position)!;
      left.splice(left.indexOf(pick), 1);
      team.space -= pick.askSalary;
      team.active.push({
        playerId: pick.playerId,
        position: pick.position,
        squad: 'active',
        overall: pick.overall,
        // The pool carries no age; 0 keeps a new signing from counting as an old starter.
        age: 0,
      });
      plan.signings.push({
        teamId: team.teamId,
        playerId: pick.playerId,
        salary: pick.askSalary,
        years: pick.askYears,
        squad: 'active',
      });
    }
    short = short.filter((team) => !stuck.has(team) && team.active.length < minimumActive);
  }
  return plan;
}
