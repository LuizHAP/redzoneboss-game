import { z } from 'zod';

export const fastForwardTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('week'), week: z.number().int() }),
  z.object({ kind: z.literal('regularSeasonEnd') }),
  z.object({ kind: z.literal('superBowl') }),
  z.object({ kind: z.literal('nextSeason') }),
]);
