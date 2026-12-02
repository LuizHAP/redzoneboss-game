# Contract: routes, pages and the route handler

Addresses are in `packages/website/game/navigation/gamePaths.ts` (`gamePaths`), the one place that
holds them. Pages are Next App Router files under `packages/website/app/`.

## Pages

| Address                   | Page file                                     | Gate                               | Renders                                                                                          |
| ------------------------- | --------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/play/groups`            | `app/play/groups/page.tsx` (exists)           | `requireSessionPlayer`             | the group list; a league group carries a "Liga" badge; a new "Criar liga com amigos" action      |
| `/play/groups/league/new` | `app/play/groups/league/new/page.tsx` (new)   | `requireSessionPlayer`             | `createLeagueScreen` (`Liga · criar`); sends an account with no username to `gamePaths.username` |
| `/play/groups/[groupId]`  | `app/play/groups/[groupId]/page.tsx` (exists) | `requireSessionPlayer`, membership | a plain group: unchanged. A league group: `leagueScreen`, whose state is the league's (below)    |
| `/play/groups/join?code=` | exists                                        | `requireSessionPlayer`             | joins by code; for a league, lands on the league page's club picker                              |
| `/group/[code]`           | `app/group/[code]/page.tsx` (exists)          | public                             | the invite landing, with the league's copy when the code's group has a league                    |

`gamePaths.leagueNew` is `/play/groups/league/new`. `gamePaths.group(groupId)` already addresses the
league page. `app/play/groups/league/new` is a static segment, so it does not collide with
`[groupId]`; `/play/groups/league` itself is `[groupId]` with an id that is not a uuid, which
answers the same not-found as any unknown group.

### The league page's states (`/play/groups/[groupId]`)

One page, chosen by `loadLeaguePage`:

| State       | When                                             | Shows                                                                                                                                |
| ----------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `picker`    | the member holds no club                         | the 32 clubs, taken ones marked with the username (`Liga · escolher clube`)                                                          |
| `lobby`     | `status = 'lobby'` and the member holds a club   | members with clubs or "sem clube", the clubs, code and link, "Começar liga" for the owner (`Liga · sala de espera`)                  |
| `running`   | `status = 'running'` and the member holds a club | the league's summary, the world switch, a link to the Central (`Liga · mudar de mundo`)                                              |
| `complete`  | `status = 'complete'`                            | the champion and "A próxima temporada ainda não está disponível nas ligas com amigos."                                               |
| `not found` | unknown id, not a member, a removed member       | `groupNotFoundScreen`: "Liga não encontrada." for a league, "Grupo não encontrado." otherwise; the two never differ for a non-member |

A removed member's group page answers the not-found at once (FR-036).

### Pages that change for a league member

| Page                                                                                                 | Change                                                                                                                 |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `/play/dashboard`                                                                                    | the week card is the league panel (`Liga · Central da semana`), the advance action is gone                             |
| `/play/roster`, `/play/schedule`, `/play/standings`, `/play/news`, `/play/players/*`, `/play/game/*` | unchanged code, the world's data; Standings and Schedule mark clubs with a human (`Liga · classificação e calendário`) |
| `/play/job`, `/play/market`, `/play/renewals`, `/play/draft`, `/play/fired`, `/play/job-offer`       | `requireSoloPlayer`: a league member is sent to `/play/dashboard` (FR-017)                                             |
| `/play/watch`, `/play/watch/[gameId]`                                                                | refused for a league member (the round's advance is the league's close): sent to the Central                           |

## The route handler

`POST /api/internal/leagues/close-due` (`app/api/internal/leagues/close-due/route.ts`).

- **Auth**: `Authorization: Bearer <LEAGUE_CRON_TOKEN>`, compared in constant time. A missing or
  wrong token answers `401` with an empty body and does nothing. `LEAGUE_CRON_TOKEN` is a new
  server-only setting; `.env.example` lists it; an unset token answers `503`, never opens the route.
- **Not behind the maintenance gate**: `proxy.ts` matches `/play`, `/admin` and `/card` only.
- **Body**: none. **Method**: `POST` only (`GET` answers `405`).
- **Work**: `closeDueLeagues(db, now, deps)` closes up to `LEAGUE_CLOSE_BATCH` leagues whose
  `deadline_at <= now`, oldest first, `via = 'deadline'`.
- **Answer** `200 { "closed": <number>, "pending": <number> }`: `pending` counts due leagues left for
  the next call. Never a name or an id. A league whose close fails is logged
  (`[league-close] ...`) and counted in neither.
- `export const maxDuration = 60`.
- Called every minute by the `pg_cron` job of `contracts/deadlineTrigger.md`.

## Realtime (P2)

No route. A private channel `league:<league id>` (`contracts/realtime.md`).
