import { z } from 'zod';

const round = z.enum(['wild_card', 'divisional', 'conference', 'super_bowl']);

const scenarioSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('alive'), round }),
  z.object({ kind: z.literal('eliminated'), round }),
  z.object({ kind: z.literal('champion') }),
  z.object({ kind: z.literal('fired') }),
]);

export const fastForwardTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('week'), week: z.number().int() }),
  z.object({ kind: z.literal('regularSeasonEnd') }),
  z.object({ kind: z.literal('superBowl') }),
  z.object({ kind: z.literal('nextSeason') }),
  z.object({ kind: z.literal('scenario'), scenario: scenarioSchema }),
]);
