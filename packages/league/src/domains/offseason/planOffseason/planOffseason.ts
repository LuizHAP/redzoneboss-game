import type { OffseasonPlayer, PlayerChange } from './types';
import { ratingChange } from '../ratingChange/ratingChange';
import { renewContract } from '../renewContract/renewContract';
import { retirementChance } from '../retirementChance/retirementChance';
import type { Random } from '../types';

// A free agent has no contract to run down or renew.
function underContract(player: OffseasonPlayer): boolean {
  return player.teamId !== null && player.status !== 'free_agent';
}

// What one offseason does to each player: the rating moves on last season's age, then the player
// turns a year older, may retire, and the contract loses a year. Players go in id order, so a seed
// always plans the same offseason.
export function planOffseason(
  players: OffseasonPlayer[],
  ceilingOf: (player: OffseasonPlayer) => number,
  random: Random
): PlayerChange[] {
  return [...players]
    .sort((a, b) => a.playerId.localeCompare(b.playerId))
    .map((player) => {
      const ratingAfter = ratingChange(
        {
          age: player.age,
          rating: player.rating,
          ceiling: ceilingOf(player),
          gamesPlayed: player.gamesPlayed,
        },
        random
      );
      const age = player.age + 1;
      const retires =
        random.next() < retirementChance({ age, rating: ratingAfter, position: player.position });
      return {
        player,
        age,
        experience: player.experience + 1,
        ratingAfter,
        contractYears: underContract(player) ? renewContract(player.contractYears, age) : 0,
        retires,
      };
    });
}
