export interface TrimPlayer {
  playerId: string;
  squad: 'active' | 'practice_squad';
  isStarter: boolean;
  overall: number;
  ceiling: number;
}

export interface RosterLimits {
  active: number;
  practiceSquad: number;
}

const CEILING_SHARE = 0.5;

export function trimValue(player: TrimPlayer): number {
  return player.overall + Math.max(0, player.ceiling - player.overall) * CEILING_SHARE;
}

export function planTrim(players: readonly TrimPlayer[], limits: RosterLimits): string[] {
  const release: string[] = [];
  for (const [squad, limit] of [
    ['active', limits.active],
    ['practice_squad', limits.practiceSquad],
  ] as const) {
    const inSquad = players.filter((player) => player.squad === squad);
    const excess = inSquad.length - limit;
    if (excess <= 0) continue;
    const candidates = inSquad
      .filter((player) => !player.isStarter)
      .sort((a, b) => trimValue(a) - trimValue(b) || a.playerId.localeCompare(b.playerId));
    release.push(...candidates.slice(0, excess).map((player) => player.playerId));
  }
  return release;
}
