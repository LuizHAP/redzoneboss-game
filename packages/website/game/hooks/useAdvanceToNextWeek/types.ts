export interface WeekGameSummary {
  id: string;
  status: string;
  playoffRound: string | null;
}

/** The week to close and its games; the ones not started are simulated before it closes. */
export interface AdvanceWeekStart {
  week: number;
  games: WeekGameSummary[];
}

export type AdvanceWeekResult = { ok: true; week: number } | { ok: false; message: string };

export interface UseAdvanceToNextWeekResult {
  advance: (start: AdvanceWeekStart) => Promise<AdvanceWeekResult | null>;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
}
