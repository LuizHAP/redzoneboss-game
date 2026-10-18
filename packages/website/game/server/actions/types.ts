export type ActionError =
  | 'not_signed_in'
  | 'game_closed'
  | 'invalid_input'
  | 'not_allowed'
  | 'stale_snap'
  | 'failed';

export interface ActionFailure {
  ok: false;
  error: ActionError;
  message?: string;
}

export type ActionResult<Data> = { ok: true; data: Data } | ActionFailure;

export type RefusalError = Extract<ActionError, 'invalid_input' | 'not_allowed' | 'stale_snap'>;

export interface PlayerActionOptions {
  /** False for a change made many times in a row, whose last step refreshes the page. */
  refreshes?: boolean;
}
