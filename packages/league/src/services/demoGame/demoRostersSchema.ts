import type { Calibration } from '@endzone/shared/types/calibration';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';
import { z } from 'zod';

const isObject = (value: unknown): boolean => typeof value === 'object' && value !== null;

export const demoRostersSchema = z
  .object({
    homeQB: z.string().optional(),
    awayQB: z.string().optional(),
    homeRBs: z.array(z.string()).optional(),
    awayRBs: z.array(z.string()).optional(),
    homeWRs: z.array(z.string()).optional(),
    awayWRs: z.array(z.string()).optional(),
    homeTeamAbbreviation: z.string().optional(),
    awayTeamAbbreviation: z.string().optional(),
    playerNames: z.array(z.tuple([z.string(), z.string()])),
    playerOVRs: z.array(z.tuple([z.string(), z.number()])),
    sharedHomeRoster: z.custom<SimulationTeamRoster>(isObject).optional(),
    sharedAwayRoster: z.custom<SimulationTeamRoster>(isObject).optional(),
    calibration: z.custom<Calibration>(isObject).optional(),
    drawInjuries: z.boolean().optional(),
    startingIds: z.array(z.string()).optional(),
  })
  .strict();
