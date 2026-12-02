import type { PlaySketch, SketchPlayer } from '@endzone/shared/types/playSketch';

import { kickoffMotion } from './kickoffMotion';
import { kickoffUnits } from './kickoffUnits';
import { UnfilledRoleError } from './kickUnits';
import { placeKickMotion } from './placeKickMotion';
import { placeKickUnits } from './placeKickUnits';
import { puntMotion } from './puntMotion';
import { puntUnits } from './puntUnits';
import { fromLineup } from './sketchKeys';
import type { KickInput, KickMotion, KickPlaced, KickRosters, SketchRandom } from './types';

const UNIT_SIZE = 11;

function toPlayer(
  p: KickPlaced,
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

function assemble(
  formation: PlaySketch['formation'],
  alignment: PlaySketch['alignment'],
  kicking: KickPlaced[],
  receiving: KickPlaced[],
  motion: KickMotion
): PlaySketch {
  return {
    formation,
    alignment,
    players: [
      ...kicking.map((p) => toPlayer(p, 'offense', motion.keys.get(p.player.id))),
      ...receiving.map((p) => toPlayer(p, 'defense', motion.keys.get(p.player.id))),
    ],
    ball: motion.ball,
    air: motion.air,
    hotId: motion.hotId,
    named: motion.named,
    endT: motion.endT,
  };
}

function layOut(
  input: KickInput,
  { kicking, receiving }: KickRosters,
  random: SketchRandom
): PlaySketch | null {
  if (kicking.players.length < UNIT_SIZE || receiving.players.length < UNIT_SIZE) return null;
  if (input.kind === 'punt') {
    const units = puntUnits(input.los, kicking, receiving, input.punterId);
    const motion = puntMotion({ input, ...units, random });
    return assemble('punt', 'punt_return', units.kicking, units.receiving, motion);
  }
  if (input.kind === 'kickoff') {
    const units = kickoffUnits(kicking, receiving);
    const motion = kickoffMotion({ input, ...units, random });
    return assemble('kickoff', 'kickoff_return', units.kicking, units.receiving, motion);
  }
  const units = placeKickUnits(input.los, kicking, receiving, input.kickerId);
  const motion = placeKickMotion({ input, ...units, random });
  return assemble('field_goal', 'field_goal_block', units.kicking, units.receiving, motion);
}

/**
 * The 22 players and the ball of a kick, laid out around what the engine decided, in the kicking
 * team's yard lines. Every roll comes from `random`. A roster that cannot fill a unit has no
 * sketch, so the field keeps the ball-only scene.
 */
export function sketchKick(
  input: KickInput,
  rosters: KickRosters,
  random: SketchRandom
): PlaySketch | null {
  try {
    return layOut(input, rosters, random);
  } catch (error) {
    if (error instanceof UnfilledRoleError) return null;
    throw error;
  }
}
