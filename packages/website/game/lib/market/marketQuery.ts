import type { MarketFilters } from '@endzone/shared/types/market';
import { z } from 'zod';

import { ALL_POSITIONS } from '@game/lib/roster/rosterFilterOptions';

import type { MarketTab } from '@/lib/analytics/eventProperties';

export const MARKET_TABS = ['cap', 'free_agents', 'trades'] as const satisfies readonly MarketTab[];
export const MIN_OVERALL_OPTIONS = [60, 65, 70, 75, 80, 85] as const;
export const MAX_AGE_OPTIONS = [25, 28, 30, 33, 36] as const;

export interface MarketQuery {
  tab: MarketTab;
  filters: MarketFilters;
  /** The team the Trades tab trades with; null for the first by name */
  partner: string | null;
}

type Raw = string | string[] | undefined;

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

const querySchema = z.object({
  tab: z.preprocess(first, z.enum(MARKET_TABS).catch('cap')),
  position: z.preprocess(first, z.enum(ALL_POSITIONS).nullable().catch(null)),
  minOverall: z.preprocess(first, z.coerce.number().int().min(0).max(99).catch(0)),
  maxAge: z.preprocess(first, z.coerce.number().int().min(18).max(60).nullable().catch(null)),
  view: z.preprocess(first, z.enum(['all', 'recommended']).catch('all')),
  team: z.preprocess(
    first,
    z
      .string()
      .regex(/^[a-z0-9-]{1,40}$/)
      .nullable()
      .catch(null)
  ),
});

export function readMarketQuery(params: Record<string, Raw>): MarketQuery {
  const { tab, position, minOverall, maxAge, view, team } = querySchema.parse(params);
  return { tab, filters: { position, minOverall, maxAge, view }, partner: team ?? null };
}
