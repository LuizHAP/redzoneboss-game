import type { BackgroundGameWorker } from '../types';
import { situationSchema } from './situationSchema';
import type { Situation } from './types';

export function toSituation(worker: BackgroundGameWorker): Situation {
  return {
    homeScore: worker.homeScore,
    awayScore: worker.awayScore,
    homeByQuarter: worker.homeByQuarter,
    awayByQuarter: worker.awayByQuarter,
    quarter: worker.quarter,
    timeRemaining: worker.timeRemaining,
    clockRunning: worker.clockRunning,
    down: worker.down,
    distance: worker.distance,
    yardLine: worker.yardLine,
    possession: worker.possession,
    homeTimeouts: worker.homeTimeouts,
    awayTimeouts: worker.awayTimeouts,
    secondHalfReceiver: worker.secondHalfReceiver,
    isOvertime: worker.isOvertime,
    overtimeNumber: worker.overtimeNumber,
    homeTeamHasPossessedInOT: worker.homeTeamHasPossessedInOT,
    awayTeamHasPossessedInOT: worker.awayTeamHasPossessedInOT,
    overtimeState: worker.overtimeState,
    playCount: worker.playCount,
    isCompleted: worker.isCompleted,
    lastPlayDescription: worker.lastPlayDescription,
    lastScoringTeam: worker.lastScoringTeam,
    lastHighlight: worker.lastHighlight,
    homeStats: worker.homeStats,
    awayStats: worker.awayStats,
    playersWithStats: [...worker.playersWithStats],
    modifiers: worker.sharedModifiers,
    ...(worker.injuries !== undefined && worker.injuries.length > 0
      ? { injuries: worker.injuries }
      : {}),
    ...(worker.seedVariation !== undefined && worker.seedVariation > 0
      ? { seedVariation: worker.seedVariation }
      : {}),
    ...(worker.coachLevels !== undefined && Object.keys(worker.coachLevels).length > 0
      ? { coachLevels: worker.coachLevels }
      : {}),
  };
}

export function parseSituation(value: unknown): Situation {
  return situationSchema.parse(value);
}

export function applySituation(worker: BackgroundGameWorker, situation: Situation): void {
  const { playersWithStats, modifiers, seedVariation, coachLevels, ...fields } = situation;
  Object.assign(worker, fields);
  worker.playersWithStats = new Set(playersWithStats);
  if (modifiers === undefined) delete worker.sharedModifiers;
  else worker.sharedModifiers = modifiers;
  if (seedVariation === undefined) delete worker.seedVariation;
  else worker.seedVariation = seedVariation;
  if (coachLevels === undefined) delete worker.coachLevels;
  else worker.coachLevels = coachLevels;
}
