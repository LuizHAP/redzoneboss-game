import type { GameModifiers } from '@endzone/shared/types/simulation';
import { z } from 'zod';

import { DEMO_MAX_SNAPS } from './demoGameLimits';
import { situationSchema } from '../backgroundGameSimulation/liveGameStore/situationSchema';
import type { GameHighlight } from '../backgroundGameSimulation/types';

const MAX_OBJECT_BYTES = 8 * 1024;
const MAX_TEXT = 600;

const count = (max: number) => z.number().int().min(0).max(max);
// A sack or a loss on a run takes a team's yards below zero.
const stat = z.number().int().min(-100000).max(100000);
const within = <T>(value: unknown): value is T =>
  typeof value === 'object' && value !== null && JSON.stringify(value).length <= MAX_OBJECT_BYTES;

const teamStats = z.object({
  totalYards: stat,
  passingYards: stat,
  rushingYards: stat,
  fieldGoalsMade: stat,
  fieldGoalsAttempted: stat,
  turnovers: stat,
  firstDowns: stat,
  thirdDownConversions: stat,
  thirdDownAttempts: stat,
  penalties: stat,
  penaltyYards: stat,
  timeOfPossessionSeconds: stat,
  possessions: stat,
});

// What a browser may hand back: a first-quarter game with no overtime, no injury and no seed
// variation, every number inside what one quarter of the engine can produce.
export const demoSituationSchema = situationSchema
  .omit({ overtimeState: true, injuries: true, seedVariation: true })
  .extend({
    homeScore: count(200),
    awayScore: count(200),
    homeByQuarter: z.array(count(200)).max(5).optional(),
    awayByQuarter: z.array(count(200)).max(5).optional(),
    quarter: z.literal(1),
    timeRemaining: count(900),
    down: z.number().int().min(1).max(4),
    distance: z.number().int().min(1).max(100),
    yardLine: count(100),
    homeTimeouts: count(3).optional(),
    awayTimeouts: count(3).optional(),
    isOvertime: z.literal(false),
    overtimeNumber: z.literal(0),
    homeTeamHasPossessedInOT: z.literal(false),
    awayTeamHasPossessedInOT: z.literal(false),
    playCount: count(DEMO_MAX_SNAPS),
    lastPlayDescription: z.string().max(MAX_TEXT).optional(),
    lastHighlight: z.custom<GameHighlight>(within).optional(),
    homeStats: teamStats,
    awayStats: teamStats,
    playersWithStats: z.array(z.string().max(64)).max(120),
    modifiers: z.custom<GameModifiers>(within).optional(),
  });
