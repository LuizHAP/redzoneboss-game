# Contract: Closing a Week

What `advanceSeasonWeek` (`packages/league/src/services/season/advanceSeasonWeek.ts`) does and returns
once this feature is in, and the league services it calls. Every function takes the week's
transaction (`tx: Database`) and is safe to call twice.

## Order inside the week's transaction

```text
generateWeekNews
recordWeekJob            -> job (the player's dismissal, if any)
recordWeekPress
closeCoachingWeek           -> blackMonday            (new; only the week that closes the regular season)
recordWeekPoints
runWeekMarket
runWeekTrades
removeOtherGamesPlays
advanceSeasonStage       -> transition
completeEmployedOffer    -> offerExpired           (new; only when transition === 'season_completed'; moves the career for a taken offer, expires a waiting one)
```

`closeCoachingWeek` runs before `advanceSeasonStage` so the season is still `regular`. The player's own
dismissal news (US2) is also written inside `closeCoachingWeek`, for a mid-season streak dismissal too:
the function is called for every week and writes that item whenever `job.dismissal !== null`.

## Result

`advanceSeasonWeek` keeps every field it returns and gains two:

```ts
{
  ...advanced,
  status,
  transition,
  dismissal: job.dismissal,
  pressExpired: press.expired,
  blackMonday: BlackMondayResult | null,
  offerExpired: EmployedOfferFacts | null,
}
```

```ts
interface BlackMondayResult {
  /** AI teams fired by this close, never the career's own */
  firings: number;
  /** Of them, how many were fired for the owner's trust (reason 'owner') */
  ownerFirings: number;
  /** The offer made to the career, when there is one */
  offer: EmployedOfferFacts | null;
}

interface EmployedOfferFacts {
  rankGap: number;
  jobScore: number;
}
```

| Situation                                                  | `blackMonday`                                   | `offerExpired`                               |
| ---------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------- |
| Any week but the one that closes the regular season        | `null`                                          | `null`                                       |
| The closing week, no AI firing                             | `{ firings: 0, ownerFirings: 0, offer: null }`  | `null`                                       |
| The closing week, firings, career employed with score ≥ 50 | `{ firings: n, ownerFirings: k, offer: { … } }` | `null`                                       |
| The closing week, firings, career dismissed or score < 50  | `{ firings: n, ownerFirings: k, offer: null }`  | `null`                                       |
| The closing week closed again (season already `playoffs`)  | `null`                                          | `null`                                       |
| The week that completes the season, an offer waiting       | `null`                                          | `{ rankGap, jobScore }` (the offer expired)  |
| The week that completes the season, a taken offer          | `null`                                          | `null` (the career moved; `answer` was sent) |
| A season with no career (the base season)                  | `null`                                          | `null`                                       |

## `closeCoachingWeek`

`packages/league/src/services/job/leagueCoaches/closeCoachingWeek.ts`

```ts
function closeCoachingWeek(
  tx: Database,
  seasonId: string,
  week: number,
  job: WeekJobResult
): Promise<BlackMondayResult | null>;
```

1. Writes the player's own dismissal item when `job.dismissal !== null` (any week), then returns
   `null` unless the season belongs to a career, is `regular` and `week >= totalWeeks`.
2. Calls `judgeLeagueCoaches` (one read of the regular games, one of the ranks), then
   `writeCoachingNews` for the new firings, then `offerEmployedJob`.

## `judgeLeagueCoaches`

`packages/league/src/services/job/leagueCoaches/judgeLeagueCoaches.ts`

```ts
function judgeLeagueCoaches(
  tx: Database,
  seasonId: string,
  week: number,
  careerTeamId: string
): Promise<{ firings: AiFiringRow[]; ranks: Map<string, number> }>;
```

Reads `loadSeasonRegularResults` once and `loadTeamStrength` once, calls the pure `judgeAiTeams`,
inserts the firings into `coach_firings` with `onConflictDoNothing` and returns the rows it newly
wrote (empty on a repeat). The career's own team is never judged.

## Pure functions (named thresholds, no database)

| Function                                                    | File                                              | Returns                          |
| ----------------------------------------------------------- | ------------------------------------------------- | -------------------------------- |
| `blackMondayVerdict({ score, owner, goal })`                | `domains/job/blackMondayRule/blackMondayRule.ts`  | `'job_score' \| 'owner' \| null` |
| `replayTeamSeason(teamId, results, ranks)`                  | `domains/job/leagueJudgement/replayTeamSeason.ts` | `TeamSeasonReplay`               |
| `judgeAiTeams({ results, ranks, careerTeamId })`            | `domains/job/leagueJudgement/judgeAiTeams.ts`     | `AiFiring[]`, ordered by team id |
| `employedOfferWanted({ score, openDismissal, newFirings })` | `domains/job/employedOffer/employedOfferRule.ts`  | `boolean`                        |
| `chooseEmployedOffer(seed, firedTeamIds)`                   | `domains/job/employedOffer/employedOfferRule.ts`  | the chosen team id               |
| `buildCoachingNews({ seasonId, week, firings, teams })`     | `domains/news/rules/coaching/coachingNews.ts`     | `BuiltNews[]`                    |

`blackMondayVerdict` is also what `dismissalReason` calls (same thresholds, no copy).

## Offer services

`packages/league/src/services/job/employedOffer/`:

```ts
function offerEmployedJob(
  tx: Database,
  input: {
    careerId: string;
    seasonId: string;
    firings: AiFiringRow[];
    ranks: Map<string, number>;
  }
): Promise<EmployedOfferFacts | null>; // null when no offer was made, or one already exists

function answerEmployedOffer(
  db: Database,
  careerId: string,
  offerId: string,
  answer: 'accept' | 'decline'
): Promise<EmployedOfferFacts & { answer: 'accepted' | 'declined' }>; // 409 when not the career's own waiting offer

function completeEmployedOffer(
  tx: Database,
  season: { id: string; careerId: string | null },
  transition: SeasonTransition
): Promise<EmployedOfferFacts | null>; // facts of the offer that expired; a taken offer is left as it is and returns null; `runOffseason` moves the career

function moveCareerToOfferedTeam(
  tx: Database,
  careerId: string,
  completedSeasonId: string
): Promise<string | null>; // the team the career moved to, for a taken offer not yet moved

function startNewTeamSeason(
  tx: Database,
  careerId: string,
  completedSeasonId: string,
  nextSeasonId: string
): Promise<void>; // writes the new season's goal row with start trust 50 for a career that moved

function loadEmployedOffer(
  db: Database,
  careerId: string,
  seasonId: string
): Promise<EmployedOfferView | null>; // waiting or taken only
```

`completeEmployedOffer` calls `moveCareerToOfferedTeam(tx, careerId, seasonId)` when the season completes. `runOffseason` calls `startNewTeamSeason` right after `openNextSeason`.

## Errors

| Case                                                                             | Result                                               |
| -------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `answerEmployedOffer` on an offer that is not the career's own, or not `waiting` | `ConflictError('There is no open offer like that.')` |
| Anything else                                                                    | the existing errors of the week's close              |
