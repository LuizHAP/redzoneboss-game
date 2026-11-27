import type { RequiredPositionPlan, RequiredPositionTeam, RosterEntry } from './types';
import { trimValue, type RosterLimits } from '../../draft/rosterTrim/planTrim';
import { AI_REQUIRED_POSITIONS } from '../marketThresholds/marketThresholds';
import type { PoolPlayer } from '../planAiSignings/planAiSignings';

const byOverall = (
  a: { overall: number; playerId: string },
  b: { overall: number; playerId: string }
) => b.overall - a.overall || a.playerId.localeCompare(b.playerId);

function victimsFor(
  roster: RosterEntry[],
  positions: readonly string[],
  activeOnly: boolean
): RosterEntry[] {
  const protectedIds = new Set(
    positions.flatMap((position) => {
      const best = roster
        .filter((entry) => entry.squad === 'active' && entry.position === position)
        .sort(byOverall)[0];
      return best ? [best.playerId] : [];
    })
  );
  return roster
    .filter(
      (entry) =>
        !entry.isStarter &&
        !protectedIds.has(entry.playerId) &&
        (!activeOnly || entry.squad === 'active')
    )
    .sort((a, b) => trimValue(a) - trimValue(b) || a.playerId.localeCompare(b.playerId));
}

export function planRequiredPositions(
  teams: RequiredPositionTeam[],
  pool: PoolPlayer[],
  limits: RosterLimits,
  positions: readonly string[] = AI_REQUIRED_POSITIONS
): RequiredPositionPlan {
  const plan: RequiredPositionPlan = { promotions: [], signings: [], releases: [] };
  const used = new Set<string>();
  const ordered = [...teams].sort((a, b) => a.teamId.localeCompare(b.teamId));

  for (const team of ordered) {
    let roster = team.roster.map((entry) => ({ ...entry }));
    let space = team.space;
    const release = (victim: RosterEntry) => {
      plan.releases.push(victim.playerId);
      roster = roster.filter((entry) => entry.playerId !== victim.playerId);
      space += victim.salary;
    };
    const activeCount = () => roster.filter((entry) => entry.squad === 'active').length;

    for (const position of positions) {
      if (roster.some((entry) => entry.squad === 'active' && entry.position === position)) continue;
      const full = activeCount() >= limits.active;
      const promoted = roster
        .filter((entry) => entry.squad === 'practice_squad' && entry.position === position)
        .sort(byOverall)[0];

      if (promoted) {
        const victim = full ? victimsFor(roster, positions, true)[0] : undefined;
        if (full && !victim) continue;
        if (victim) release(victim);
        promoted.squad = 'active';
        plan.promotions.push({ teamId: team.teamId, playerId: promoted.playerId });
        continue;
      }

      const candidates = pool
        .filter((player) => player.position === position && !used.has(player.playerId))
        .sort(byOverall);
      const affordable = full ? undefined : candidates.find((player) => player.askSalary <= space);
      const attempts = affordable ? [affordable] : candidates;
      for (const player of attempts) {
        let victim: RosterEntry | undefined;
        if (full || player.askSalary > space) {
          victim = victimsFor(roster, positions, full).find(
            (entry) => space + entry.salary >= player.askSalary
          );
          if (!victim) continue;
        }
        if (victim) release(victim);
        space -= player.askSalary;
        used.add(player.playerId);
        roster.push({
          playerId: player.playerId,
          position,
          squad: 'active',
          overall: player.overall,
          ceiling: player.overall,
          isStarter: false,
          salary: player.askSalary,
        });
        plan.signings.push({
          teamId: team.teamId,
          playerId: player.playerId,
          salary: player.askSalary,
          years: player.askYears,
          squad: 'active',
        });
        break;
      }
    }
  }
  return plan;
}
