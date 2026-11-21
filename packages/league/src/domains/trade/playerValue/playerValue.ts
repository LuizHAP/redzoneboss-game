import type { RosterNeedKind } from '@endzone/shared/types/rosterNeeds';

import { askingContract } from '../../market/askingContract/askingContract';
import { POSITION_PRICE } from '../../market/marketThresholds/marketThresholds';
import { rosterNeeds } from '../../market/rosterNeeds/rosterNeeds';
import { startsAtPosition } from '../../market/startsAtPosition/startsAtPosition';
import {
  CONTRACT_MAX,
  CONTRACT_MIN,
  CONTRACT_WEIGHT,
  DEPTH_DISCOUNT,
  NEED_BONUS,
  VALUE_BASE_OVERALL,
  YOUTH_AGE,
  YOUTH_BONUS,
} from '../tradeThresholds/tradeThresholds';
import type { TradeRosterPlayer } from '../types';

export interface ValueInput {
  position: string;
  overall: number;
  age: number;
  salary: number;
  minimumSalary: number;
  need: RosterNeedKind | null;
  starts: boolean;
}

function ageCurve(age: number): number {
  if (age >= 34) return 0.6;
  if (age >= 31) return 0.8;
  return age <= YOUTH_AGE ? YOUTH_BONUS : 1;
}

function needFactor(input: ValueInput): number {
  if (input.need === 'week1') return NEED_BONUS.week1;
  if (input.need === 'starter') return NEED_BONUS.starter;
  return input.starts ? 1 : DEPTH_DISCOUNT;
}

export function playerValue(input: ValueInput): number {
  const above = Math.max(0, input.overall - VALUE_BASE_OVERALL);
  const worth = above ** 2 * (POSITION_PRICE[input.position] ?? 1) * ageCurve(input.age);
  const ask = askingContract({
    position: input.position,
    overall: input.overall,
    age: input.age,
    unsignedWeeks: 0,
    minimumSalary: input.minimumSalary,
  }).salary;
  const surplus = ask > 0 ? (ask - input.salary) / ask : 0;
  const contract = Math.min(CONTRACT_MAX, Math.max(CONTRACT_MIN, 1 + CONTRACT_WEIGHT * surplus));
  return worth * contract * needFactor(input);
}

// What a player is worth to a team, judged against the team's other active players: for one it
// receives, the roster before the trade; for one it gives, the roster without him.
export function valueToTeam(
  player: TradeRosterPlayer,
  team: TradeRosterPlayer[],
  minimumSalary: number
): number {
  const others = team.filter((p) => p.status === 'active' && p.playerId !== player.playerId);
  const need = rosterNeeds(others).find((n) => n.position === player.position)?.kind ?? null;
  const starts = startsAtPosition(
    player.position,
    player.overall,
    others.filter((p) => p.position === player.position).map((p) => p.overall)
  );
  return playerValue({ ...player, minimumSalary, need, starts });
}
