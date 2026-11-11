export type ActionError =
  | 'not_signed_in'
  | 'game_closed'
  | 'invalid_input'
  | 'not_allowed'
  | 'stale_snap'
  | 'game_over'
  | 'career_busy'
  | 'career_dismissed'
  | 'release_blocked'
  | 'failed';

export interface ActionFailure {
  ok: false;
  error: ActionError;
  message?: string;
  /** With `release_blocked`: the league's reason code. */
  code?: string;
  /** With `stale_snap`: the snap the game is at, to send the next change with. */
  currentSnap?: number;
}

export type ActionResult<Data> = { ok: true; data: Data } | ActionFailure;

export type RefusalError = Extract<
  ActionError,
  'invalid_input' | 'not_allowed' | 'stale_snap' | 'game_over' | 'release_blocked'
>;

export interface PlayerActionOptions {
  /** The action's name in its timing line. */
  name?: string;
  /** False for a change made many times in a row, whose last step refreshes the page. */
  refreshes?: boolean;
  /** True for the one action a dismissed coach may take: accepting a job offer. */
  allowDismissed?: boolean;
}
