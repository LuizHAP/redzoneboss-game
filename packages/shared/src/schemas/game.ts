import { z } from 'zod';

import { partialWithoutDefaults } from './partialWithoutDefaults';

// Game status enum values
export const gameStatuses = ['scheduled', 'in_progress', 'completed', 'postponed'] as const;
export type GameStatus = (typeof gameStatuses)[number];

// Season status enum values
export const seasonStatuses = [
  'upcoming',
  'preseason',
  'regular',
  'playoffs',
  'completed',
] as const;
export type SeasonStatus = (typeof seasonStatuses)[number];

// Play type enum values - using different name to avoid conflict with types/game.ts
export const playTypeValues = [
  'run',
  'pass',
  'punt',
  'field_goal',
  'kickoff',
  'extra_point',
  'two_point_conversion',
  'kneel',
  'spike',
  'screen',
  'draw',
  'play_action',
  'qb_sneak',
] as const;
export type PlayTypeValue = (typeof playTypeValues)[number];

// Time remaining regex pattern (MM:SS format)
const timeRemainingPattern = /^[0-5]?[0-9]:[0-5][0-9]$/;

/**
 * Base season schema (without refinements)
 */
const seasonBaseSchema = z.object({
  id: z.string().min(1, 'Season ID is required'),
  year: z
    .number()
    .int()
    .min(1920, 'Year must be 1920 or later')
    .max(2100, 'Year cannot exceed 2100'),
  name: z
    .string()
    .min(1, 'Season name is required')
    .max(100, 'Season name must be 100 characters or less'),
  status: z.enum(seasonStatuses, { error: 'Invalid season status' }),
  startDate: z
    .string()
    .datetime({ message: 'Start date must be a valid ISO date string' })
    .optional()
    .nullable(),
  endDate: z
    .string()
    .datetime({ message: 'End date must be a valid ISO date string' })
    .optional()
    .nullable(),
  currentWeek: z
    .number()
    .int()
    .min(0, 'Current week cannot be negative')
    .max(22, 'Current week cannot exceed 22'),
  totalWeeks: z
    .number()
    .int()
    .min(1, 'Total weeks must be at least 1')
    .max(22, 'Total weeks cannot exceed 22'),
});

/**
 * Season validation schema with business logic refinements
 */
export const seasonSchema = seasonBaseSchema
  .refine((data) => data.currentWeek <= data.totalWeeks, {
    message: 'Current week cannot exceed total weeks',
  })
  .refine(
    (data) => {
      if (
        data.startDate !== undefined &&
        data.startDate !== null &&
        data.startDate !== '' &&
        data.endDate !== undefined &&
        data.endDate !== null &&
        data.endDate !== ''
      ) {
        return new Date(data.startDate) < new Date(data.endDate);
      }
      return true;
    },
    { message: 'Start date must be before end date' }
  );

/**
 * Season creation schema (without ID)
 */
export const createSeasonSchema = seasonBaseSchema.omit({ id: true });

/**
 * Season update schema (all fields optional)
 */
export const updateSeasonSchema = seasonBaseSchema.partial().omit({ id: true });

/**
 * Base game schema (without refinements)
 */
const gameBaseSchema = z.object({
  id: z.string().min(1, 'Game ID is required'),
  homeTeamId: z.string().min(1, 'Home team ID is required'),
  awayTeamId: z.string().min(1, 'Away team ID is required'),
  stadiumId: z.string().min(1, 'Stadium ID is required'),
  seasonId: z.string().min(1, 'Season ID is required'),
  scheduledDate: z.string().min(1, 'Scheduled date is required'), // ISO date string
  week: z.number().int().min(1, 'Week must be at least 1').max(22, 'Week cannot exceed 22'),
  status: z.enum(gameStatuses, { error: 'Invalid game status' }),
  homeScore: z.number().int().min(0, 'Home score cannot be negative'),
  awayScore: z.number().int().min(0, 'Away score cannot be negative'),
  quarter: z
    .number()
    .int()
    .min(0, 'Quarter cannot be negative')
    .max(5, 'Quarter cannot exceed 5 (overtime)'),
  timeRemaining: z
    .string()
    .regex(timeRemainingPattern, 'Time must be in MM:SS format')
    .optional()
    .nullable(),
  possession: z.string().min(1).optional().nullable(),
});

/**
 * Game validation schema with business logic refinements
 */
export const gameSchema = gameBaseSchema.refine((data) => data.homeTeamId !== data.awayTeamId, {
  message: 'Home team and away team cannot be the same',
});

/**
 * Game creation schema (without ID)
 */
export const createGameSchema = gameBaseSchema.omit({ id: true });

/**
 * Game update schema (all fields optional)
 */
export const updateGameSchema = gameBaseSchema.partial().omit({ id: true });

/**
 * Play validation schema
 */
export const playSchema = z.object({
  id: z.string().min(1, 'Play ID is required'),
  gameId: z.string().min(1, 'Game ID is required'),
  quarter: z
    .number()
    .int()
    .min(1, 'Quarter must be at least 1')
    .max(5, 'Quarter cannot exceed 5 (overtime)'),
  time: z.string().regex(timeRemainingPattern, 'Time must be in MM:SS format'),
  down: z.number().int().min(1, 'Down must be at least 1').max(4, 'Down cannot exceed 4'),
  distance: z
    .number()
    .int()
    .min(0, 'Distance cannot be negative')
    .max(100, 'Distance cannot exceed 100 yards'),
  yardLine: z
    .number()
    .int()
    .min(0, 'Yard line cannot be negative')
    .max(100, 'Yard line cannot exceed 100'),
  playType: z.enum(playTypeValues, { error: 'Invalid play type' }),
  result: z.string().min(1, 'Result is required').max(500, 'Result must be 500 characters or less'),
  yardsGained: z
    .number()
    .int()
    .min(-100, 'Yards gained cannot be less than -100')
    .max(100, 'Yards gained cannot exceed 100'),
  playerId: z.string().min(1).optional().nullable(),
  description: z
    .string()
    .min(1, 'Description is required')
    .max(1000, 'Description must be 1000 characters or less'),
  teamId: z.string().min(1, 'Team ID is required'),
  isScoring: z.boolean(),
});

/**
 * Play creation schema (without ID)
 */
export const createPlaySchema = playSchema.omit({ id: true });

/**
 * Play update schema (all fields optional except keys)
 */
export const updatePlaySchema = playSchema.partial().required({ id: true, gameId: true });

/**
 * Base team game stats schema (without refinements)
 */
const teamGameStatsBaseSchema = z.object({
  id: z.string().min(1, 'ID is required'),
  gameId: z.string().min(1, 'Game ID is required'),
  teamId: z.string().min(1, 'Team ID is required'),
  totalYards: z.number().int().default(0),
  passingYards: z.number().int().default(0),
  rushingYards: z.number().int().default(0),
  turnovers: z.number().int().min(0, 'Turnovers cannot be negative').default(0),
  timeOfPossession: z
    .string()
    .regex(timeRemainingPattern, 'Time must be in MM:SS format')
    .optional()
    .nullable(),
  firstDowns: z.number().int().min(0, 'First downs cannot be negative').default(0),
  thirdDownConversions: z.number().int().min(0).default(0),
  thirdDownAttempts: z.number().int().min(0).default(0),
  penalties: z.number().int().min(0, 'Penalties cannot be negative').default(0),
  penaltyYards: z.number().int().min(0, 'Penalty yards cannot be negative').default(0),
});

/**
 * Team game stats validation schema with business logic refinements
 */
export const teamGameStatsSchema = teamGameStatsBaseSchema
  .refine((data) => data.thirdDownConversions <= data.thirdDownAttempts, {
    message: 'Third down conversions cannot exceed third down attempts',
  })
  .refine((data) => data.totalYards === data.passingYards + data.rushingYards, {
    message: 'Total yards must equal passing yards plus rushing yards',
  });

/**
 * Team game stats creation schema (without ID)
 */
export const createTeamGameStatsSchema = teamGameStatsBaseSchema.omit({ id: true });

/**
 * Team game stats update schema (all fields optional except keys)
 */
export const updateTeamGameStatsSchema = partialWithoutDefaults(teamGameStatsBaseSchema).required({
  id: true,
});

/**
 * Game summary validation schema (composite)
 */
export const gameSummarySchema = z.object({
  game: gameSchema,
  homeTeamStats: teamGameStatsSchema,
  awayTeamStats: teamGameStatsSchema,
  scoringPlays: z.array(playSchema),
});

// Type exports inferred from schemas
export type SeasonInput = z.infer<typeof seasonSchema>;
export type CreateSeasonInput = z.infer<typeof createSeasonSchema>;
export type UpdateSeasonInput = z.infer<typeof updateSeasonSchema>;
export type GameInput = z.infer<typeof gameSchema>;
export type CreateGameInput = z.infer<typeof createGameSchema>;
export type UpdateGameInput = z.infer<typeof updateGameSchema>;
export type PlayInput = z.infer<typeof playSchema>;
export type CreatePlayInput = z.infer<typeof createPlaySchema>;
export type UpdatePlayInput = z.infer<typeof updatePlaySchema>;
export type TeamGameStatsInput = z.infer<typeof teamGameStatsSchema>;
export type CreateTeamGameStatsInput = z.infer<typeof createTeamGameStatsSchema>;
export type UpdateTeamGameStatsInput = z.infer<typeof updateTeamGameStatsSchema>;
export type GameSummaryInput = z.infer<typeof gameSummarySchema>;
