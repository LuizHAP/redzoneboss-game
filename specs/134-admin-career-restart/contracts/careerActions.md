# Contract: the career Server Actions and the league functions

All three actions are `'use server'` functions built with `playerAction`, take **no input** (`z.undefined()`), act only on `player.userId` of the verified session, and use `allowDismissed: true`.

| Action                      | File                                                         | Result data                                      | Effect                                                       |
| --------------------------- | ------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------ |
| `restartCareer()`           | `packages/website/game/server/actions/me/restartCareer.ts`   | `null`                                           | deletes every career of the admin                            |
| `leaveTeam()` (Change Team) | `packages/website/game/server/actions/me/leaveTeam.ts`       | `null`                                           | same delete, event `tool: 'change_team'` (was: `endCareer`)  |
| `resetSeason()`             | `packages/website/game/server/actions/season/resetSeason.ts` | `{ seasonId: string }` (the new career's season) | deletes every career, starts one with the team the admin had |

## Answers (`ActionResult`)

| Case                                                             | Answer                                                                          | Rows changed       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------ |
| no session                                                       | `{ ok: false, error: 'not_signed_in' }`                                         | none               |
| signed in, not an admin (any environment)                        | `{ ok: false, error: 'not_allowed' }`                                           | none               |
| admin without an active career                                   | `{ ok: false, error: 'not_allowed', message: 'There is no career to restart' }` | none               |
| career being fast-forwarded                                      | `{ ok: false, error: 'career_busy', message }` (from `playerAction`)            | none               |
| dismissed career                                                 | accepted                                                                        | as the success row |
| a database failure, or a career season pinned in `game_settings` | `{ ok: false, error: 'failed' }`                                                | none (rolled back) |
| success                                                          | `{ ok: true, data }`                                                            | see above          |

The environment never changes an answer: the three work in production for an admin. `createSeason` and
`generatePlayoffs` keep refusing with `not_allowed` unless `developmentToolsEnabled(player.admin)`.

After a success each action sends `admin_career_restarted` once (`adminCareerRestartedEvent.md`). A refusal or failure sends nothing.

## Shared server helper (not an action)

`packages/website/game/server/actions/me/deleteOwnCareers.ts`:

```ts
deleteOwnCareers(player: VerifiedPlayer, tool: 'restart' | 'change_team'): Promise<null>
```

Throws `ActionRefusal('not_allowed')` for a non-admin or a player without a career, calls `deleteCareers(getDatabase(), player.userId)`, then sends the event. Used by `restartCareer` and `leaveTeam`.

## League functions (`packages/league/src/services/career/`)

```ts
// deleteCareers.ts
deleteCareers(db: Database, userId: string): Promise<DeletedCareers>
// restartCareerWithTeam.ts
restartCareerWithTeam(db: Database, userId: string, teamId: string): Promise<{ deleted: DeletedCareers; career: ActiveCareer }>
```

- `deleteCareers` runs in one `db.transaction`, locks the user's `careers` rows `for update`, deletes in the order of `data-model.md`, and returns `careersDeleted: 0, active: null` for a user with none. It never selects by anything but the user's own career ids; it has no parameter that names a career.
- `restartCareerWithTeam` runs `deleteCareers` then `startCareer(tx, userId, teamId)` in one transaction; a failure in either leaves every row as it was.
- `endCareer` and `chooseCareerTeam` are unchanged.
