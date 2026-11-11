import type { PlayerChange } from '../../offseason/planOffseason/types';

// The other teams' bench players whose contract ends leave for free agency; the coach's team keeps
// its automatic renewal.
export function planExpiringReleases(changes: PlayerChange[], coachTeamId: string): string[] {
  return changes
    .filter(
      ({ player, retires }) =>
        !retires &&
        player.teamId !== null &&
        player.teamId !== coachTeamId &&
        player.status !== 'free_agent' &&
        !player.isStarter &&
        player.contractYears === 1
    )
    .map(({ player }) => player.playerId);
}
