# Contract: draft Server Actions and page data

Every action goes through `playerAction`, so a session, a career and an active coach are required;
a dismissed coach gets `not_allowed`. Results are `ActionResult<T>`; a refusal is an `ActionRefusal`.

## Actions (`packages/website/game/server/actions/draft/`)

| Action          | Input                                          | Success                                                        | Refusals                                                                                                                        |
| --------------- | ---------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `makeDraftPick` | `{ overall: int, prospectId: string }`         | `{ pick: DraftedProspect, next: slot }`                        | `stale_pick` (`overall` is not the current pick), `not_your_pick`, `prospect_unavailable`, `no_cap_space` with the space needed |
| `autoPick`      | `{ overall: int }`                             | the same, by `chooseProspect`                                  | `stale_pick`, `not_your_pick`, `no_cap_space` (the pick is passed instead when nothing is affordable)                           |
| `passPick`      | `{ overall: int }`                             | `{ next: slot }`                                               | `stale_pick`, `not_your_pick`                                                                                                   |
| `simDraft`      | `{ mode: 'next' \| 'to_my_pick' \| 'to_end' }` | `{ picks: int, state: 'on_clock' \| 'waiting' \| 'complete' }` | `draft_complete`, `on_the_clock` when `next` or `to_my_pick` is asked with the coach already on the clock                       |

`next` makes exactly one pick of the team on the clock; `to_my_pick` stops with the coach on the
clock (or at the end when he has none left); `to_end` makes the coach's remaining picks by auto-pick.
The last pick of any action runs `completeDraft`.

## Read models (league services, called by the page and the Central)

- `loadDraftPage(db, scope)` returns `DraftPageData`. The board lists only `drafted = false`
  prospects, best rank first, and carries `rangeLow`, `rangeHigh` and `potential`, never
  `overall_rating`. Drafted prospects appear in the feed and the class with their real rating.
- `loadDraftBlock(db, scope)` returns `DraftBlockData`, or null when the season has no draft.

## Guard

`readyForWeekOne(tx, seasonId)` throws `ConflictError('The draft is not complete', 'draft_open')`;
the week advance, the watch round and the live and instant game starts surface it as a refusal with a
link to `gamePaths.draft`.

## Page

`/play/draft` (`app/play/draft/page.tsx`, `gamePaths.draft`). It redirects to the Central when the
career has no draft for its year. Server component loads `loadDraftPage`; the client calls the
actions and refreshes the route after each.

## Events

| Event               | Where   | Properties                                 |
| ------------------- | ------- | ------------------------------------------ |
| `draft_viewed`      | browser | `state`: `on_clock`, `waiting`, `complete` |
| `draft_pick_made`   | server  | `by`: `coach`, `auto`; `round`; `position` |
| `draft_pick_passed` | server  | `reason`: `no_cap_space`, `coach`          |
| `draft_simulated`   | server  | `mode`, `picks`                            |
| `draft_completed`   | server  | `rookies`                                  |
