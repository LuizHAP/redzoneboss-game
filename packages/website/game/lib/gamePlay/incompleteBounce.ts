import type { PathSegment } from '@endzone/shared/types/playPath';

import type { SceneSegment } from './replayTypes';

const BOUNCE_YARDS = 4;
const BOUNCE_MS = 470;
/** The first hop's height, 10 px on the design's 260 px field */
const BOUNCE_HEIGHT = 10 / 260;
const BOUNCE_WIDTH = 4;
const END_LINE = 110;

/**
 * A pass no one caught hops on twice past its target, 4 yards along the throw, as the design
 * draws it; the server's path ends at the target.
 */
export function withBounce(segments: SceneSegment[], path: PathSegment[]): SceneSegment[] {
  const thrown = segments.at(-1);
  if (thrown?.kind !== 'air' || path.at(-1)?.caught !== false) return segments;
  const ahead = thrown.to.yard >= thrown.from.yard ? 1 : -1;
  const yard = Math.min(END_LINE, Math.max(-10, thrown.to.yard + ahead * BOUNCE_YARDS));
  const bounce: SceneSegment = {
    kind: 'bounce',
    from: thrown.to,
    to: { yard, lane: thrown.to.lane },
    team: thrown.team,
    start: thrown.end,
    end: thrown.end + BOUNCE_MS,
    arc: BOUNCE_HEIGHT,
    width: BOUNCE_WIDTH,
  };
  return [...segments, bounce];
}
