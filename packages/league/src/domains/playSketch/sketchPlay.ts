import type { PlaySketch, SketchPlayer } from '@endzone/shared/types/playSketch';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { defenseMotion } from './defenseMotion';
import { placePlayers } from './fieldStarters';
import { chooseAlignment, chooseFormation, defenseSlots, offenseSlots } from './formations';
import { passMotion } from './passMotion';
import { runMotion } from './runPath';
import { fromLineup } from './sketchKeys';
import type { Placed, SketchOutcome, SketchRandom } from './types';

const RUNS = new Set(['run', 'draw', 'qb_sneak']);
const PASSES = new Set(['pass', 'screen', 'play_action']);

export interface SketchInput {
  playType: string;
  outcome: SketchOutcome;
  /** The offense's own yard line before the snap */
  los: number;
  down: number;
  distance: number;
  offense: SimulationTeamRoster;
  defense: SimulationTeamRoster;
}

function toPlayer(
  p: Placed,
  side: SketchPlayer['side'],
  keys: SketchPlayer['keys'] | undefined
): SketchPlayer {
  return {
    id: p.player.id,
    number: p.player.number ?? 0,
    name: `${p.player.firstName} ${p.player.lastName}`,
    position: p.player.position,
    overall: p.player.overallRating,
    side,
    keys: keys ?? fromLineup(p.x, p.y, []),
    route: false,
  };
}

/**
 * The 22 players and the ball of a run or a pass, laid out around what the engine decided. Every
 * roll comes from `random`, a stream of its own, so the play's result never depends on it. Other
 * play types, and a penalty that wiped out the play, have no sketch.
 */
export function sketchPlay(input: SketchInput, random: SketchRandom): PlaySketch | null {
  const { playType, outcome, los } = input;
  const run = RUNS.has(playType);
  if ((!run && !PASSES.has(playType)) || outcome.result === 'penalty') return null;

  const formation = chooseFormation(playType, input.down, input.distance, random);
  const alignment = chooseAlignment(formation);
  const credited = [outcome.primaryPlayerId, outcome.secondaryPlayerId].filter(
    (id): id is string => id !== undefined
  );
  const offense = placePlayers(input.offense, offenseSlots(formation), los, credited);
  const defense = placePlayers(
    input.defense,
    defenseSlots(alignment),
    los,
    outcome.defensivePlayerId === undefined ? [] : [outcome.defensivePlayerId]
  );

  const motion = run
    ? runMotion({ playType, outcome, los, offense, random })
    : passMotion({ playType, outcome, los, offense, random });
  const reaction = defenseMotion({
    defense,
    offense,
    motion,
    los,
    creditedId: outcome.defensivePlayerId,
    random,
  });

  const runsRoute = (p: Placed) =>
    p.player.id === motion.hotId || (!run && /^(wr|te|rb)/.test(p.slot.role));
  const players = [
    ...offense.map((p) => ({
      ...toPlayer(p, 'offense', motion.keys.get(p.player.id)),
      route: runsRoute(p),
    })),
    ...defense.map((p) => toPlayer(p, 'defense', reaction.keys.get(p.player.id))),
  ];

  return {
    formation,
    alignment,
    players,
    ball: motion.ball,
    air: motion.air,
    hotId: motion.hotId,
    named: [...motion.named, ...reaction.named],
    endT: motion.endT,
  };
}
