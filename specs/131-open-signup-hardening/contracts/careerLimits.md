# Contract: career start limits

## League

`packages/league/src/services/career/careerStartLimits.ts`

- `CAREER_START_LIMITS = { account: { careers: 5, windowHours: 24 }, game: { careers: 200, windowHours: 1 } }`:
  the only place the numbers live (FR-005).
- `findCareerStartLimit(db, userId, now): Promise<CareerLimitHit | null>` counts in the database
  (`careers.started_at`), account first, then game-wide without admins' careers.

`packages/league/src/services/career/chooseCareerTeam.ts`

```ts
declare function chooseCareerTeam(
  db: Database,
  userId: string,
  teamId: string,
  options?: { limited?: boolean; now?: Date } // limited defaults to false, now to new Date()
): Promise<ActiveCareer>;
```

Inside its one transaction, in this order:

1. the active career's own team → return it (no count, no write, as today; FR-002);
2. `limited` and `findCareerStartLimit` hits → throw `CareerLimitReachedError(scope, retryAt)`; the
   transaction rolls back, the active career stays active, no row is written (FR-004);
3. otherwise end the active career, if any, and `startCareer` (as today).

Existing callers (tests, `careerSeasonForTest`) pass no options and are not limited.

## Server Action `chooseTeam` (`packages/website/game/server/actions/me/chooseTeam.ts`)

Input unchanged: `{ teamId }`. Calls `chooseCareerTeam(db, player.userId, teamId, { limited: !player.admin })`.

On `CareerLimitReachedError`:

- sends `career_limit_reached { scope }` through `captureServerEvent(player, …)`;
- answers `{ ok: false, error: 'not_allowed', message }` with English copy (FR-004):

| Scope     | Message                                                                         |
| --------- | ------------------------------------------------------------------------------- |
| `account` | You started 5 franchises in the last 24 hours. Try again in about {N} hours.    |
| `game`    | Too many new franchises are starting right now. Try again in about {N} minutes. |

`{N}` is the whole number of hours (account, at least 1) or minutes (game, at least 1) until
`retryAt`, rounded up. `franchise_chosen` is not sent.

## Franchise screen

`FranchiseProvider.selectFranchise` keeps `result.message` as its `error` when there is one (otherwise
today's "Failed to save franchise selection"). `FranchiseScreen` renders `error` in a destructive
`Alert` (`TeamPickRefusal`) above the filters; the player stays on the screen.
