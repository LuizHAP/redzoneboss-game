import type { PlayerChange } from '../../offseason/planOffseason/types';

export type CoachRenewals = 'decided' | 'automatic';

export interface CoachExpirations {
  changes: PlayerChange[];
  freed: string[];
}

function expiring(change: PlayerChange, coachTeamId: string): boolean {
  const { player } = change;
  return (
    !change.retires &&
    player.teamId === coachTeamId &&
    player.status !== 'free_agent' &&
    player.contractYears === 1
  );
}

// In `decided` mode the coach's ending contracts end unless he renewed them; in `automatic` mode
// (nobody to decide) they keep the automatic renewal the plan already made.
export function planCoachExpirations(
  changes: PlayerChange[],
  coachTeamId: string,
  mode: CoachRenewals
): CoachExpirations {
  if (mode === 'automatic') return { changes, freed: [] };
  const freed: string[] = [];
  const planned = changes.map((change) => {
    if (!expiring(change, coachTeamId)) return change;
    const { renewalSalary, renewalYears } = change.player;
    if (renewalSalary == null || renewalYears == null) {
      freed.push(change.player.playerId);
      return change;
    }
    return { ...change, contractYears: renewalYears, salary: renewalSalary };
  });
  return { changes: planned, freed };
}
