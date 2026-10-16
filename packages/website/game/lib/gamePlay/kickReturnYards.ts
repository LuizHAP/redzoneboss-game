import type { PlayPath } from '@endzone/shared/types/playPath';

/** How far a kick was run back: the ground after the kick, in the kicking team's yard lines. */
export function kickReturnYards(path: PlayPath | null | undefined): number | undefined {
  const [kick, run] = path?.segments ?? [];
  if (kick?.kind !== 'kick' || run === undefined) return undefined;
  return Math.round(run.from - run.to);
}
