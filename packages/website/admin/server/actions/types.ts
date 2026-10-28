export type AdminActionError =
  | 'not_found'
  | 'invalid_input'
  | 'not_allowed'
  | 'confirm_owner'
  | 'failed';

export type AdminActionResult<Data> =
  | { ok: true; data: Data }
  | { ok: false; error: AdminActionError; message?: string };

export interface InviteOutcome {
  invited: string[];
  restored: string[];
  alreadyInvited: string[];
  invalid: string[];
  /** Stored, but the welcome email did not go out */
  failed: string[];
}
