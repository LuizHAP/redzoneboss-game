export interface AdvanceSeasonWeekRequest {
  seasonId?: string | undefined;
  /** The week the caller closes; without it, the season's stored week. */
  week?: number | undefined;
}

export interface CreateSeasonRequest {
  year?: number | undefined;
  name?: string | undefined;
  /** Pins the season in game_settings, so test seasons do not take over the player's league. */
  setAsCurrent?: boolean | undefined;
}
