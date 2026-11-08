/**
 * The ball's path on a play, for the field's replay. Yard lines are the offense's own: 0 its goal
 * line, 100 the other's, from -10 to 110 across both end zones.
 */
export interface PathSegment {
  /** `air` a pass in flight, `kick` a kick in flight, `ground` the ball carried */
  kind: 'air' | 'ground' | 'kick';
  from: number;
  to: number;
  /** Who has the ball: the offense, or the defense on a return */
  team: 'offense' | 'defense';
  /** A pass in flight that no one caught */
  caught?: boolean;
  side?: 'left' | 'middle' | 'right';
  /** A kick the defense got a hand on at the line */
  blocked?: boolean;
}

export interface PlayPath {
  segments: PathSegment[];
}
