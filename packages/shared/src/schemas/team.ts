import { z } from 'zod';

// Conference enum values
export const conferences = ['AFC', 'NFC'] as const;
export type Conference = (typeof conferences)[number];

// Division enum values
export const divisions = ['North', 'South', 'East', 'West'] as const;
export type Division = (typeof divisions)[number];

// Surface type enum values
export const surfaceTypes = ['grass', 'turf'] as const;
export type SurfaceType = (typeof surfaceTypes)[number];

// Roof type enum values
export const roofTypes = ['open', 'dome', 'retractable'] as const;
export type RoofType = (typeof roofTypes)[number];

/**
 * Stadium validation schema
 */
export const stadiumSchema = z.object({
  id: z.string().min(1, 'Stadium ID is required'),
  name: z
    .string()
    .min(1, 'Stadium name is required')
    .max(100, 'Stadium name must be 100 characters or less'),
  city: z.string().min(1, 'City is required').max(50, 'City must be 50 characters or less'),
  state: z.string().min(2, 'State is required').max(50, 'State must be 50 characters or less'),
  capacity: z
    .number()
    .int()
    .min(1000, 'Capacity must be at least 1,000')
    .max(150000, 'Capacity must be 150,000 or less'),
  surfaceType: z.enum(surfaceTypes, {
    errorMap: () => ({ message: 'Surface type must be grass or turf' }),
  }),
  roofType: z.enum(roofTypes, {
    errorMap: () => ({ message: 'Roof type must be open, dome, or retractable' }),
  }),
});

/**
 * Stadium creation schema (without ID)
 */
export const createStadiumSchema = stadiumSchema.omit({ id: true });

/**
 * Stadium update schema (all fields optional)
 */
export const updateStadiumSchema = stadiumSchema.partial().omit({ id: true });

/**
 * Team validation schema
 */
export const teamSchema = z.object({
  id: z.string().min(1, 'Team ID is required'),
  name: z
    .string()
    .min(1, 'Team name is required')
    .max(50, 'Team name must be 50 characters or less'),
  city: z.string().min(1, 'City is required').max(50, 'City must be 50 characters or less'),
  abbreviation: z.string().length(3, 'Abbreviation must be exactly 3 characters').toUpperCase(),
  conference: z.enum(conferences, {
    errorMap: () => ({ message: 'Conference must be AFC or NFC' }),
  }),
  division: z.enum(divisions, {
    errorMap: () => ({ message: 'Division must be North, South, East, or West' }),
  }),
  logoUrl: z.string().url('Logo URL must be a valid URL').optional().nullable(),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Primary color must be a valid hex color (e.g., #FF0000)'),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Secondary color must be a valid hex color (e.g., #0000FF)'),
  stadiumId: z.string().min(1, 'Stadium ID is required'),
});

/**
 * Team creation schema (without ID)
 */
export const createTeamSchema = teamSchema.omit({ id: true });

/**
 * Team update schema (all fields optional)
 */
export const updateTeamSchema = teamSchema.partial().omit({ id: true });

/**
 * Base team stats schema (without refinements)
 */
const teamStatsBaseSchema = z.object({
  teamId: z.string().min(1, 'Team ID is required'),
  seasonId: z.string().min(1, 'Season ID is required'),
  wins: z.number().int().min(0, 'Wins cannot be negative').max(17, 'Wins cannot exceed 17'),
  losses: z.number().int().min(0, 'Losses cannot be negative').max(17, 'Losses cannot exceed 17'),
  ties: z.number().int().min(0, 'Ties cannot be negative').max(17, 'Ties cannot exceed 17'),
  pointsFor: z.number().int().min(0, 'Points for cannot be negative'),
  pointsAgainst: z.number().int().min(0, 'Points against cannot be negative'),
  divisionRank: z.number().int().min(1).max(4).optional().nullable(),
  conferenceRank: z.number().int().min(1).max(16).optional().nullable(),
});

/**
 * Team stats validation schema with business logic refinements
 */
export const teamStatsSchema = teamStatsBaseSchema.refine(
  (data) => data.wins + data.losses + data.ties <= 17,
  { message: 'Total games (wins + losses + ties) cannot exceed 17' }
);

/**
 * Team stats creation schema
 */
export const createTeamStatsSchema = teamStatsSchema;

/**
 * Team stats update schema (all fields optional except keys)
 */
export const updateTeamStatsSchema = teamStatsBaseSchema
  .partial()
  .required({ teamId: true, seasonId: true });

// Type exports inferred from schemas
export type StadiumInput = z.infer<typeof stadiumSchema>;
export type CreateStadiumInput = z.infer<typeof createStadiumSchema>;
export type UpdateStadiumInput = z.infer<typeof updateStadiumSchema>;
export type TeamInput = z.infer<typeof teamSchema>;
export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;
export type TeamStatsInput = z.infer<typeof teamStatsSchema>;
export type CreateTeamStatsInput = z.infer<typeof createTeamStatsSchema>;
export type UpdateTeamStatsInput = z.infer<typeof updateTeamStatsSchema>;
