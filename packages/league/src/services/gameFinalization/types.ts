export interface FinalScore {
  home: number;
  away: number;
}

export interface FinalizeGameResult {
  finalized: boolean;
  reason?: 'already_completed' | 'not_found';
}
