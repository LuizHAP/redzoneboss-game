/** Where the flow starts: HQ knows the week, the live game knows only its game. */
export type AdvanceWeekStart = { week: number } | { gameId: string };

export type AdvanceWeekResult = { ok: true; week: number } | { ok: false; message: string };

export interface UseAdvanceToNextWeekResult {
  advance: (start: AdvanceWeekStart) => Promise<AdvanceWeekResult | null>;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
}
