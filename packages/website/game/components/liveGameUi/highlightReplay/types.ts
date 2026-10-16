import type { ReplaySize } from '@game/lib/gamePlay/replayGeometry';
import type { HighlightSequence, ReplayScene, TeamSide } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface HighlightReplayProps {
  sequence: HighlightSequence;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

/** What each layer of a replay draws from: the scene, the replay's clock and the field's size. */
export interface ReplayLayerProps {
  scene: ReplayScene;
  /** Milliseconds since the replay began */
  time: number;
  size: ReplaySize;
  /** 1, or 0.75 on a phone */
  scale: number;
  colorOf: (team: TeamSide | null) => string;
  /** The color for what is drawn on the grass, which may be the team's second */
  fieldColorOf: (team: TeamSide | null) => string;
}
