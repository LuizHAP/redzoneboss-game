import type {
  ProspectBand,
  ProspectKind,
  ProspectStatus,
} from '@endzone/database/schema/partnerProspects';

// The database's lists again, without pulling the schema into the browser; the types keep them equal.
export const PROSPECT_KINDS = [
  'fan_page',
  'podcast',
  'fantasy',
  'creator',
  'video',
] as const satisfies readonly ProspectKind[];

export const PROSPECT_BANDS = [
  '0-1k',
  '1k-10k',
  '10k-50k',
  '50k+',
] as const satisfies readonly ProspectBand[];

export const PROSPECT_STATUSES = [
  'new',
  'dm_sent',
  'follow_up',
  'replied',
  'accepted',
  'declined',
  'stalled',
] as const satisfies readonly ProspectStatus[];

// One round is at most what the briefing asks for in a week, with room to spare.
export const MAX_ROUND = 100;
