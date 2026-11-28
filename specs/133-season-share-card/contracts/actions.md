# Contract: Server Actions and services

Both actions are `'use server'` modules under `packages/website/game/server/actions/seasonCard/`,
built with `playerAction` (session, game flag, career busy, Zod input, `refresh()` on success,
expected refusals as results).

## `createSeasonCard()`

```ts
export async function createSeasonCard(): Promise<ActionResult<OwnSeasonCard>>;
// input schema: z.object({})
```

| Situation                                               | Answer                                                                                                                                                            | Stored                                          | Sent                  |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------- |
| no session                                              | `{ ok: false, error: 'not_signed_in' }`                                                                                                                           | nothing                                         | nothing               |
| no career                                               | `{ ok: false, error: 'not_allowed', message: 'Choose a team first' }`                                                                                             | nothing                                         | nothing               |
| the career's current season is not `completed`          | `{ ok: false, error: 'not_allowed', message: 'The season is not over yet' }`                                                                                      | nothing                                         | nothing               |
| the career season already has a card                    | `{ ok: true, data: { id, year } }` of that card                                                                                                                   | nothing                                         | nothing               |
| the username is not chosen yet (`usernameChosen` false) | `{ ok: false, error: 'not_allowed', message: 'Choose your username before creating a card', code: 'username_not_chosen' }`; the Central links to `/play/username` | nothing                                         | nothing               |
| 10 creations in the last 24 hours                       | `{ ok: false, error: 'not_allowed', message: 'Too many cards today. Try again tomorrow.' }`                                                                       | nothing                                         | nothing               |
| otherwise                                               | `{ ok: true, data: { id, year } }` of the new card                                                                                                                | one `season_cards`, one `season_card_creations` | `card_generated` once |

Service: `createSeasonCard(db, input: CreateSeasonCardInput, now = new Date()): Promise<CreatedSeasonCard>`
in `packages/league/src/services/seasonCard/createSeasonCard.ts`:

1. `readCareerSeasonCard(db, careerId, seasonId)`; if found, return `{ card, created: false }`.
2. `readSeasonCardFacts(db, input, now)`: the season (`id = seasonId`, `career_id = careerId`,
   `status = 'completed'`, else `ApiError('The season is not over yet', 409)`), the
   `team_stats` row of `(teamId, seasonId)`, `finish = playoff_finish ?? 'missed'`,
   `city = CITY_ONLY_TEAMS[teamId].city`, `rankingPosition` (research R14), `username`.
3. In one transaction: lock `users` row of `userId` (`for update`); read the card again (return it
   when another request made it); count creations since `now - 24 h`; at
   `SEASON_CARD_DAILY_LIMIT` throw `ApiError('Too many cards today. Try again tomorrow.', 429)`;
   insert the card with `newSeasonCardId()`; insert a creation row; delete that account's creation
   rows older than `now - 24 h`.

## `deleteSeasonCard(input)`

```ts
const deleteSeasonCardInput = z.object({
  cardId: z.string().refine(isSeasonCardId),
  place: z.enum(['central', 'card_page']),
});
export async function deleteSeasonCard(
  input: z.input<typeof deleteSeasonCardInput>
): Promise<ActionResult<{ deleted: true }>>;
// playerAction options: { name: 'deleteSeasonCard', allowDismissed: true, ungated: true }
// ungated: neither the game's flag nor an admin's fast-forward holds the owner's delete back
```

| Situation                                 | Answer                                                                   | Stored             | Sent                |
| ----------------------------------------- | ------------------------------------------------------------------------ | ------------------ | ------------------- |
| no session                                | `{ ok: false, error: 'not_signed_in' }`                                  | nothing            | nothing             |
| malformed id or unknown `place`           | `{ ok: false, error: 'invalid_input', … }`                               | nothing            | nothing             |
| the card is another account's, or no card | `{ ok: false, error: 'not_allowed', message: 'This card is not yours' }` | the card stays     | nothing             |
| the owner's card                          | `{ ok: true, data: { deleted: true } }`                                  | the row is deleted | `card_deleted` once |

Service: `deleteSeasonCard(db, cardId, userId): Promise<boolean>` in
`packages/league/src/services/seasonCard/deleteSeasonCard.ts`:
`delete from season_cards where id = ? and user_id = ? returning id`; true when a row went. The
action throws `ActionRefusal('not_allowed', 'This card is not yours')` on false. Creation rows are
not touched.

## Readers (no action, server only)

| Function                                                                     | File                                                  | Answer                                                                   |
| ---------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| `getOwnSeasonCard(player: TeamPlayer)`                                       | `game/server/data/seasonCard/getOwnSeasonCard.ts`     | `OwnSeasonCard \| null` for `(player.career.id, player.career.seasonId)` |
| `readPublicSeasonCard(cardId: string)`                                       | `game/server/data/seasonCard/readPublicSeasonCard.ts` | `PublicSeasonCard \| null`; null for a malformed id without a read       |
| `seasonCardExists(cardId: string)`                                           | `game/server/data/seasonCard/seasonCardExists.ts`     | `boolean`; false for a malformed id without a read                       |
| `readSeasonCard(db, cardId)`, `readCareerSeasonCard(db, careerId, seasonId)` | `league/src/services/seasonCard/readSeasonCard.ts`    | `SeasonCardRow \| null`                                                  |

## `deleteCareers` (FR-023)

`deleteSeasonRows(tx, scope)` adds
`tx.delete(seasonCards).where(inArray(seasonCards.careerId, scope.careerIds))`.
`season_card_creations` is not touched.
