import type { FieldHighlight } from './types';

/** How strongly each earlier play's trail stays on the field, the last one first. */
export const TRAIL_OPACITIES = [0.35, 0.15] as const;

// A kick ends a drive and a quarter's end flips the field, so only snaps from scrimmage leave a trail
function isScrimmagePlay(highlight: FieldHighlight): boolean {
  const segments = highlight.path?.segments ?? [];
  return (
    highlight.kind !== 'end_of_quarter' &&
    highlight.kind !== 'final' &&
    segments.length > 0 &&
    segments.every(({ kind }) => kind !== 'kick')
  );
}

/**
 * The earlier plays' trails once `next` takes the field from `shown`: the drive's last two, the
 * most recent first; a new drive, a kick or a new quarter starts with none.
 */
export function nextTrails(
  trails: FieldHighlight[],
  shown: FieldHighlight | null,
  next: FieldHighlight
): FieldHighlight[] {
  if (shown === null || !isScrimmagePlay(shown) || !isScrimmagePlay(next)) return [];
  if (shown.offenseIsHome !== next.offenseIsHome || shown.quarter !== next.quarter) return [];
  return [shown, ...trails].slice(0, TRAIL_OPACITIES.length);
}
