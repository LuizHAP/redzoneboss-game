import type { OvertimeState } from '@endzone/engine/overtime/overtime';
import { INJURY_NAMES } from '@endzone/shared/types/injury';
import type { GameModifiers } from '@endzone/shared/types/simulation';
import { z } from 'zod';

import type { GameHighlight } from '../types';

const side = z.enum(['home', 'away']);
const level = z.enum(['conservative', 'balanced', 'aggressive']);
const isObject = (value: unknown): boolean => typeof value === 'object' && value !== null;

const teamGameStats = z.object({
  totalYards: z.number(),
  passingYards: z.number(),
  rushingYards: z.number(),
  fieldGoalsMade: z.number(),
  fieldGoalsAttempted: z.number(),
  turnovers: z.number(),
  firstDowns: z.number(),
  thirdDownConversions: z.number(),
  thirdDownAttempts: z.number(),
  penalties: z.number(),
  penaltyYards: z.number(),
  timeOfPossessionSeconds: z.number(),
  possessions: z.number(),
});

const gameInjury = z.object({
  playerId: z.string(),
  playerName: z.string(),
  teamId: z.string(),
  position: z.string(),
  name: z.enum(INJURY_NAMES),
  weeks: z.number().nullable(),
  starter: z.boolean(),
  playCount: z.number(),
  afterKickoff: z.boolean().optional(),
});

export const situationSchema = z.object({
  homeScore: z.number(),
  awayScore: z.number(),
  homeByQuarter: z.array(z.number()).optional(),
  awayByQuarter: z.array(z.number()).optional(),
  quarter: z.number(),
  timeRemaining: z.number(),
  clockRunning: z.boolean().optional(),
  down: z.number(),
  distance: z.number(),
  yardLine: z.number(),
  possession: side,
  homeTimeouts: z.number().optional(),
  awayTimeouts: z.number().optional(),
  secondHalfReceiver: side.optional(),
  isOvertime: z.boolean(),
  overtimeNumber: z.number(),
  homeTeamHasPossessedInOT: z.boolean(),
  awayTeamHasPossessedInOT: z.boolean(),
  overtimeState: z.custom<OvertimeState>(isObject).optional(),
  playCount: z.number(),
  isCompleted: z.boolean(),
  lastPlayDescription: z.string().optional(),
  lastScoringTeam: side.optional(),
  lastHighlight: z.custom<GameHighlight>(isObject).optional(),
  homeStats: teamGameStats,
  awayStats: teamGameStats,
  playersWithStats: z.array(z.string()),
  modifiers: z.custom<GameModifiers>(isObject).optional(),
  seedVariation: z.number().int().positive().optional(),
  injuries: z.array(gameInjury).optional(),
  coachLevels: z.object({ home: level.optional(), away: level.optional() }).optional(),
});
