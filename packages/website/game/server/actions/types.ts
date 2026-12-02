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
  /** True for an action a dismissed coach may take: accepting a job offer, deleting a season card. */
  allowDismissed?: boolean;
  /** True for an action that works while an admin is fast-forwarding the player's career. */
  allowBusy?: boolean;
  /**
   * True for an action on the player's own data that neither the game's flag nor an admin's
   * fast-forward holds back: deleting a season card. It still needs a session.
   */
  ungated?: boolean;
  /** True for an action that assumes one coach per world: a friends league's member is refused. */
  soloOnly?: boolean;
}
