import { z } from 'zod';

import { partialWithoutDefaults } from './partialWithoutDefaults';

// NFL positions constant array - using different name to avoid conflict with types/player.ts
export const positionValues = [
  'QB',
  'RB',
  'FB',
  'WR',
  'TE', // Offense - Skill positions
  'LT',
  'LG',
  'C',
  'RG',
  'RT', // Offense - Offensive line
  'DE',
  'DT',
  'NT',
  'OLB',
  'ILB',
  'MLB', // Defense - Front seven
  'CB',
  'FS',
  'SS', // Defense - Secondary
  'K',
  'P',
  'LS', // Special teams
] as const;

export type PositionValue = (typeof positionValues)[number];

// Position group mapping for validation and filtering
export const positionGroups = {
  offense: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'] as const,
  defense: ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'] as const,
  specialTeams: ['K', 'P', 'LS'] as const,
} as const;

/**
 * Player validation schema
 */
export const playerSchema = z.object({
  id: z.string().min(1, 'Player ID is required'),
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name must be 50 characters or less'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be 50 characters or less'),
  position: z.enum(positionValues, { error: 'Invalid position' }),
  teamId: z.string().min(1).optional().nullable(),
  number: z
    .number()
    .int()
    .min(0, 'Jersey number must be 0 or greater')
    .max(99, 'Jersey number must be 99 or less'),
  age: z
    .number()
    .int()
    .min(18, 'Player must be at least 18 years old')
    .max(50, 'Player age cannot exceed 50'),
  height: z
    .number()
    .int()
    .min(60, 'Height must be at least 60 inches (5 feet)')
    .max(90, 'Height cannot exceed 90 inches (7.5 feet)'),
  weight: z
    .number()
    .int()
    .min(150, 'Weight must be at least 150 lbs')
    .max(400, 'Weight cannot exceed 400 lbs'),
  college: z
    .string()
    .min(1, 'College is required')
    .max(100, 'College name must be 100 characters or less'),
  experience: z
    .number()
    .int()
    .min(0, 'Experience cannot be negative')
    .max(25, 'Experience cannot exceed 25 years'),
  overallRating: z
    .number()
    .int()
    .min(40, 'Overall rating must be at least 40')
    .max(99, 'Overall rating cannot exceed 99'),
  salary: z.number().min(0, 'Salary cannot be negative'),
  contractYears: z
    .number()
    .int()
    .min(0, 'Contract years cannot be negative')
    .max(10, 'Contract cannot exceed 10 years'),
});

/**
 * Player creation schema (without ID)
 */
export const createPlayerSchema = playerSchema.omit({ id: true });

/**
 * Player update schema (all fields optional)
 */
export const updatePlayerSchema = playerSchema.partial().omit({ id: true });

/**
 * Base player stats schema (without refinements)
 */
const playerStatsBaseSchema = z.object({
  playerId: z.string().min(1, 'Player ID is required'),
  seasonId: z.string().min(1, 'Season ID is required'),
  gamesPlayed: z
    .number()
    .int()
    .min(0, 'Games played cannot be negative')
    .max(17, 'Games played cannot exceed 17'),

  // Passing stats
  passingYards: z.number().int().min(0).optional().default(0),
  passingTouchdowns: z.number().int().min(0).optional().default(0),
  interceptions: z.number().int().min(0).optional().default(0),
  completions: z.number().int().min(0).optional().default(0),
  attempts: z.number().int().min(0).optional().default(0),

  // Rushing stats
  rushingYards: z.number().int().optional().default(0), // Can be negative
  rushingTouchdowns: z.number().int().min(0).optional().default(0),
  carries: z.number().int().min(0).optional().default(0),

  // Receiving stats
  receivingYards: z.number().int().optional().default(0), // Can be negative
  receivingTouchdowns: z.number().int().min(0).optional().default(0),
  receptions: z.number().int().min(0).optional().default(0),
  targets: z.number().int().min(0).optional().default(0),

  // Defense stats
  tackles: z.number().int().min(0).optional().default(0),
  sacks: z.number().min(0).optional().default(0), // Can be 0.5 sacks
  forcedFumbles: z.number().int().min(0).optional().default(0),
  defensiveInterceptions: z.number().int().min(0).optional().default(0),

  // Kicking stats
  fieldGoalsMade: z.number().int().min(0).optional().default(0),
  fieldGoalsAttempted: z.number().int().min(0).optional().default(0),
  extraPointsMade: z.number().int().min(0).optional().default(0),
  extraPointsAttempted: z.number().int().min(0).optional().default(0),
});

/**
 * Player stats validation schema with business logic refinements
 */
export const playerStatsSchema = playerStatsBaseSchema
  .refine((data) => (data.completions ?? 0) <= (data.attempts ?? 0), {
    message: 'Completions cannot exceed attempts',
  })
  .refine((data) => (data.receptions ?? 0) <= (data.targets ?? 0), {
    message: 'Receptions cannot exceed targets',
  })
  .refine((data) => (data.fieldGoalsMade ?? 0) <= (data.fieldGoalsAttempted ?? 0), {
    message: 'Field goals made cannot exceed field goals attempted',
  })
  .refine((data) => (data.extraPointsMade ?? 0) <= (data.extraPointsAttempted ?? 0), {
    message: 'Extra points made cannot exceed extra points attempted',
  });

/**
 * Player stats creation schema
 */
export const createPlayerStatsSchema = playerStatsSchema;

/**
 * Player stats update schema (all fields optional except keys)
 */
export const updatePlayerStatsSchema = partialWithoutDefaults(playerStatsBaseSchema).required({
  playerId: true,
  seasonId: true,
});

/**
 * Player rating attributes schema (for detailed player ratings)
 */
export const playerRatingsSchema = z.object({
  playerId: z.string().min(1, 'Player ID is required'),

  // Physical attributes
  speed: z.number().int().min(0).max(99),
  acceleration: z.number().int().min(0).max(99),
  strength: z.number().int().min(0).max(99),
  agility: z.number().int().min(0).max(99),
  stamina: z.number().int().min(0).max(99),
  injury: z.number().int().min(0).max(99),
  toughness: z.number().int().min(0).max(99),

  // Skill attributes (position-dependent)
  awareness: z.number().int().min(0).max(99),
  throwPower: z.number().int().min(0).max(99).optional(),
  throwAccuracy: z.number().int().min(0).max(99).optional(),
  carrying: z.number().int().min(0).max(99).optional(),
  catching: z.number().int().min(0).max(99).optional(),
  routeRunning: z.number().int().min(0).max(99).optional(),
  blocking: z.number().int().min(0).max(99).optional(),
  tackle: z.number().int().min(0).max(99).optional(),
  hitPower: z.number().int().min(0).max(99).optional(),
  manCoverage: z.number().int().min(0).max(99).optional(),
  zoneCoverage: z.number().int().min(0).max(99).optional(),
  kickPower: z.number().int().min(0).max(99).optional(),
  kickAccuracy: z.number().int().min(0).max(99).optional(),
});

// Type exports inferred from schemas
export type PlayerInput = z.infer<typeof playerSchema>;
export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;
export type UpdatePlayerInput = z.infer<typeof updatePlayerSchema>;
export type PlayerStatsInput = z.infer<typeof playerStatsSchema>;
export type CreatePlayerStatsInput = z.infer<typeof createPlayerStatsSchema>;
export type UpdatePlayerStatsInput = z.infer<typeof updatePlayerStatsSchema>;
export type PlayerRatingsInput = z.infer<typeof playerRatingsSchema>;
