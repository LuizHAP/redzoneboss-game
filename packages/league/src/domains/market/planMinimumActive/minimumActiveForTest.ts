import type { MinimumActiveEntry, MinimumActiveTeam } from './types';
import { BACKUPS, STARTERS } from '../../draft/teamNeeds/constants';
import type { PoolPlayer } from '../planAiSignings/planAiSignings';

export const MIN = 1_000_000;

export function entry(
  playerId: string,
  position: string,
  over: Partial<MinimumActiveEntry> = {}
): MinimumActiveEntry {
  return { playerId, position, squad: 'active', overall: 60, age: 27, ...over };
}

export function depthWithout(prefix: string, drop: string[] = []): MinimumActiveEntry[] {
  const slots = Object.entries(STARTERS).flatMap(([position, starters]) =>
    Array<string>(starters + BACKUPS).fill(position)
  );
  for (const position of drop) slots.splice(slots.lastIndexOf(position), 1);
  return slots.map((position, i) => entry(`${prefix}-${String(i).padStart(2, '0')}`, position));
}

export function practice(prefix: string, overalls: number[]): MinimumActiveEntry[] {
  return overalls.map((overall, i) =>
    entry(`${prefix}-ps${i}`, 'WR', { squad: 'practice_squad', overall })
  );
}

export function team(
  teamId: string,
  roster: MinimumActiveEntry[],
  space = 50 * MIN
): MinimumActiveTeam {
  return { teamId, space, roster };
}

export function free(
  playerId: string,
  position: string,
  overall: number,
  askSalary = MIN
): PoolPlayer {
  return { playerId, position, overall, askSalary, askYears: 2 };
}

export function plentyOfFreeAgents(askSalary = MIN): PoolPlayer[] {
  return Object.keys(STARTERS).flatMap((position) =>
    [50, 51, 52].map((overall) => free(`fa-${position}-${overall}`, position, overall, askSalary))
  );
}

export const activeCount = (roster: MinimumActiveEntry[]) =>
  roster.filter((player) => player.squad === 'active').length;
