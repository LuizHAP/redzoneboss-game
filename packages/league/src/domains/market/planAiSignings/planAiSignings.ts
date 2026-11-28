import { ROSTER_LIMITS } from '@endzone/shared/constants/app';

import type { Random } from '../../offseason/types';
import {
  AI_ACTS_CHANCE,
  AI_MAX_SIGNINGS_PER_RUN,
  STARTERS_BY_POSITION,
} from '../marketThresholds/marketThresholds';

export interface AiTeam {
  teamId: string;
  space: number;
  activeCount: number;
  practiceSquadCount: number;
  overallsByPosition: Record<string, number[]>;
}

export interface PoolPlayer {
  playerId: string;
  position: string;
  overall: number;
  askSalary: number;
  askYears: number;
}

export interface AiSigning {
  teamId: string;
  playerId: string;
  salary: number;
  years: number;
  squad: 'active' | 'practice_squad';
}

function strengthAt(overalls: number[], starters: number): number {
  const top = [...overalls].sort((a, b) => b - a).slice(0, starters);
  while (top.length < starters) top.push(0);
  return top.reduce((sum, value) => sum + value, 0) / starters;
}

function weakestStarter(overalls: number[], starters: number): number {
  const top = [...overalls].sort((a, b) => b - a);
  return top.length < starters ? 0 : (top[starters - 1] ?? 0);
}

export function positionsWeakestFirst(team: Pick<AiTeam, 'overallsByPosition'>): string[] {
  return Object.keys(STARTERS_BY_POSITION).sort(
    (a, b) =>
      strengthAt(team.overallsByPosition[a] ?? [], STARTERS_BY_POSITION[a] ?? 1) -
        strengthAt(team.overallsByPosition[b] ?? [], STARTERS_BY_POSITION[b] ?? 1) ||
      a.localeCompare(b)
  );
}

function isFull(team: AiTeam): boolean {
  return (
    team.activeCount >= ROSTER_LIMITS.ACTIVE_ROSTER &&
    team.practiceSquadCount >= ROSTER_LIMITS.PRACTICE_SQUAD
  );
}

function bestFor(team: AiTeam, pool: PoolPlayer[], position: string): PoolPlayer | undefined {
  const starters = STARTERS_BY_POSITION[position] ?? 1;
  const bar = weakestStarter(team.overallsByPosition[position] ?? [], starters);
  return pool
    .filter((p) => p.position === position && p.overall > bar && p.askSalary <= team.space)
    .sort((a, b) => b.overall - a.overall || a.playerId.localeCompare(b.playerId))[0];
}

// Teams go in id order and each acts with a fixed chance, so a seed always plans the same market.
export function planAiSignings(teams: AiTeam[], pool: PoolPlayer[], random: Random): AiSigning[] {
  const available = [...pool];
  const signings: AiSigning[] = [];
  for (const source of [...teams].sort((a, b) => a.teamId.localeCompare(b.teamId))) {
    if (random.next() >= AI_ACTS_CHANCE) continue;
    const team: AiTeam = { ...source, overallsByPosition: { ...source.overallsByPosition } };
    for (let signed = 0; signed < AI_MAX_SIGNINGS_PER_RUN && !isFull(team); signed += 1) {
      let pick: PoolPlayer | undefined;
      for (const position of positionsWeakestFirst(team)) {
        pick = bestFor(team, available, position);
        if (pick !== undefined) break;
      }
      if (pick === undefined) break;
      const squad = team.activeCount < ROSTER_LIMITS.ACTIVE_ROSTER ? 'active' : 'practice_squad';
      signings.push({
        teamId: team.teamId,
        playerId: pick.playerId,
        salary: pick.askSalary,
        years: pick.askYears,
        squad,
      });
      available.splice(available.indexOf(pick), 1);
      team.space -= pick.askSalary;
      if (squad === 'active') team.activeCount += 1;
      else team.practiceSquadCount += 1;
      team.overallsByPosition[pick.position] = [
        ...(team.overallsByPosition[pick.position] ?? []),
        pick.overall,
      ];
    }
  }
  return signings;
}
