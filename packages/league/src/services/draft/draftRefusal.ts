export type DraftRefusalCode =
  | 'stale_pick'
  | 'not_your_pick'
  | 'prospect_unavailable'
  | 'no_cap_space'
  | 'draft_complete'
  | 'on_the_clock'
  | 'draft_open'
  | 'no_draft';

export class DraftRefusal extends Error {
  constructor(
    readonly code: DraftRefusalCode,
    message: string,
    readonly spaceNeeded?: number
  ) {
    super(message);
    this.name = 'DraftRefusal';
  }
}
