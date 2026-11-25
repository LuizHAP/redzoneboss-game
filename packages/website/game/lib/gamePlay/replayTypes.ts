import type { FieldHighlight } from './types';

export type TeamSide = 'home' | 'away';

/** Where the field is in the last play's highlights. */
export interface HighlightSequence {
  /** The highlight on the field, replaying or at rest; none without highlights */
  highlight: FieldHighlight | null;
  /** Changes with each replay, so a highlight like the last one starts over */
  replayKey: string;
  /** The last highlight has played out and rests until the next play */
  resting: boolean;
}

/** A routine play's badge as the design writes it, with a team's abbreviation where it goes. */
export interface RoutineReplay {
  badge: WordPart[];
  /** The badge's color: a team's, or neutral */
  team: TeamSide | null;
  /** An extra point, drawn as a field goal with a shorter flight */
  posts?: 'good' | 'wide' | 'blocked';
}

/** A spot in the offense's frame: its own yard line, and the lane across, 0 its left sideline, 1 its right. */
export interface FieldSpot {
  yard: number;
  lane: number;
}

/** A stretch of the ball's path with its timing, in milliseconds from the start of the replay. */
export interface SceneSegment {
  /** `bounce` an incomplete pass hopping on past its target */
  kind: 'air' | 'kick' | 'ground' | 'bounce';
  from: FieldSpot;
  to: FieldSpot;
  /** A run's cut: the two control points of its curve */
  bend?: [FieldSpot, FieldSpot];
  team: TeamSide;
  start: number;
  end: number;
  /** How high its arc rises, as a share of the field's height; 0 on the ground */
  arc: number;
  /** The trail's width in px on a wide screen */
  width: number;
}

export type MarkKind = 'catch' | 'swap' | 'x' | 'star' | 'rays' | 'rest' | 'posts';

export interface SceneMark {
  kind: MarkKind;
  at: FieldSpot;
  time: number;
  /** Whose color it takes; none for the neutral marks */
  team: TeamSide | null;
}

export interface SceneBadge {
  label: string;
  /** A routine play's badge, with the teams' abbreviations where the design puts them */
  parts?: WordPart[];
  /** Its background: the team's color, or a near black for the neutral ones */
  team: TeamSide | null;
  /** Prefixed with the team's abbreviation, as "ATL +22 YARDS" */
  withAbbreviation: boolean;
}

/** An end zone lit up: the posts' after a good kick, the scorer's on a touchdown. */
export interface EndZoneLight {
  /** The one the offense attacks, or its own behind it */
  endZone: 'attacked' | 'own';
  color: string;
  start: number;
  /** Its opacity as it comes on, fading over `fade` ms down to `rest` of it */
  opacity: number;
  fade: number;
  rest: number;
}

/** A piece of the line under a big word: its text, or a team's abbreviation */
export type WordPart = string | { team: TeamSide };

/** A big word across the field for a big moment. */
export interface SceneWord {
  text: string;
  /** The line under it, as "GAME-WINNING 47-YD FG · ATL 20–17 CHI · 0:00" */
  line?: WordPart[];
  /** The team's colors, amber for a loose ball, near black between quarters */
  tone: 'team' | 'amber' | 'neutral';
  team: TeamSide | null;
  start: number;
  end: number;
  /** A share of the full size: the neutral words are smaller */
  size: number;
  /** Where its band opens from: the side its team comes from, or the middle */
  origin: 'left' | 'right' | 'center';
}

/** Everything a highlight's replay draws, and when. */
export interface ReplayScene {
  /** The offense's direction on the drawn field */
  attacksRight: boolean;
  segments: SceneSegment[];
  marks: SceneMark[];
  /** When the ball stops and the badge comes in */
  stop: number;
  /** None between quarters */
  badge: SceneBadge | null;
  /** The ball rests at 65% once it stops: a pass no one caught, a missed kick */
  dimBall: boolean;
  lights: EndZoneLight[];
  word: SceneWord | null;
}
