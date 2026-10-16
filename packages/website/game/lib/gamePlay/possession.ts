import type { ReplayScene, TeamSide } from './replayTypes';

const other = (team: TeamSide): TeamSide => (team === 'home' ? 'away' : 'home');

/**
 * Who has the ball at `time` in a replay: the team that snapped it, then the other team where the
 * ball changes hands (a pick, a lost fumble, a kick caught by the returner or come to rest).
 */
export function holderAt(scene: ReplayScene, time: number): TeamSide | null {
  let holder = scene.segments[0]?.team ?? null;
  if (holder === null) return null;
  const changes = scene.marks.filter((mark) => mark.time <= time).sort((a, b) => a.time - b.time);
  for (const mark of changes) {
    if ((mark.kind === 'swap' || mark.kind === 'catch') && mark.team !== null) holder = mark.team;
    else if (mark.kind === 'rest') holder = other(holder);
  }
  return holder;
}
