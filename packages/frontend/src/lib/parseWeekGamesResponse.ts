export interface WeekGameSummary {
  id: string;
  status: string;
}

interface WeekGamesApiResponse {
  success?: boolean;
  data?: { games?: WeekGameSummary[] };
  games?: WeekGameSummary[];
}

/**
 * `GET /schedule/week/:week` responds with `{ success, data: { week, games, count } }` —
 * the games list is nested under `data.games`, not `data` itself. Reading `data`
 * directly silently produces an object (not an array), so every other game in the
 * week gets skipped when simulating the rest of the week on advance (see
 * docs/BACKLOG.md). Centralized here so that parsing can't regress unnoticed.
 */
export function parseWeekGamesResponse(response: WeekGamesApiResponse): WeekGameSummary[] {
  if (response.success === true) {
    return response.data?.games ?? [];
  }
  return response.games ?? [];
}
