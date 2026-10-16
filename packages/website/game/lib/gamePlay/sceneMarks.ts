import type { PathSegment } from '@endzone/shared/types/playPath';

import type { SceneMark, SceneSegment, TeamSide } from './replayTypes';
import type { FieldHighlight } from './types';

const mark = (
  kind: SceneMark['kind'],
  segment: SceneSegment,
  team: TeamSide | null
): SceneMark => ({ kind, at: segment.to, time: segment.end, team });

/** Where a pass or a kick came down: caught, picked off, fallen incomplete, run back or at rest. */
function landing(segment: SceneSegment, next: SceneSegment | undefined, caught: boolean) {
  if (segment.kind === 'air') {
    if (!caught) return mark('x', segment, null);
    return next && next.team !== segment.team
      ? mark('swap', segment, next.team)
      : mark('catch', segment, segment.team);
  }
  return next ? mark('catch', segment, next.team) : mark('rest', segment, null);
}

/**
 * The marks along a play's path: each catch, a change of possession, a pass no one caught, a kick
 * returned or at rest; a star where a sack went down, a ring where a fumble was lost.
 */
export function sceneMarksOf(
  highlight: FieldHighlight,
  path: PathSegment[],
  segments: SceneSegment[],
  defense: TeamSide
): SceneMark[] {
  const marks = segments.flatMap((segment, i) =>
    segment.kind === 'ground' || segment.kind === 'bounce'
      ? []
      : [landing(segment, segments[i + 1], path[i]?.caught !== false)]
  );
  const last = segments.at(-1);
  if (!last) return marks;
  if (highlight.isSack === true) marks.push(mark('star', last, defense));
  if (highlight.kind === 'fumble') marks.push(mark('swap', last, defense));
  return marks;
}
