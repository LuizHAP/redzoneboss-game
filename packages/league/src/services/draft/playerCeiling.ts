import type { Player } from '@endzone/shared/types/player';

import { PlayerDevelopmentService } from '../playerDevelopment/playerDevelopment';

const development = new PlayerDevelopmentService();
const ROOKIE_AGE = 22;

export function playerCeiling(player: {
  position: string;
  overallRating: number;
  age: number;
  experience?: number;
}): number {
  return development.calculatePotential({
    position: player.position,
    overallRating: player.overallRating,
    age: player.age,
    experience: player.experience ?? Math.max(0, player.age - ROOKIE_AGE),
  } as Player).potentialCeiling;
}
