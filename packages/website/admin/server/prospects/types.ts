import type { ProspectStatus } from '@admin/lib/prospects/types';

/** Who changes a status: an admin in the panel, or the Grok bot through the API. */
export type StatusAuthor = { source: 'admin'; userId: string } | { source: 'bot' };

export interface StatusChangeInput {
  prospect: { id: string } | { handle: string };
  status: ProspectStatus;
  note: string | null;
  author: StatusAuthor;
}

export type StatusChangeOutcome =
  | { ok: false; error: 'not_found' }
  | { ok: true; changed: boolean; handle: string; status: ProspectStatus; statusAt: string };
