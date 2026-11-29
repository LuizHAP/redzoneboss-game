# Contract: The Offer to an Employed Coach

The route, the Server Action, the Central's block and the agenda row. The artboards are `HqJobOffer`,
`HqJobOfferPhone` (the block) and `JobOffer`, `JobOfferPhone` (the screen) on the Design canvas
"Redzone Boss Admin", page "Carreira". Copy is English.

## Route

| Item     | Value                                                                                      |
| -------- | ------------------------------------------------------------------------------------------ |
| Path     | `/play/job-offer`, `gamePaths.jobOffer` in `packages/website/game/navigation/gamePaths.ts` |
| Page     | `packages/website/app/play/job-offer/page.tsx` (a Next App Router file)                    |
| Screen   | `packages/website/game/screens/jobOfferScreen/jobOfferScreen.tsx`                          |
| Guard    | `requireTeamPlayer(gamePaths.jobOffer)`; no session goes to login as every game page       |
| No offer | `redirect(gamePaths.dashboard)` when `getEmployedOffer(player)` is `null`                  |
| Query    | none                                                                                       |

The page is not a career tab: `careerPaths.ts` and the tabs are unchanged.

## Data

`getEmployedOffer(player)` in `packages/website/game/server/data/job/getEmployedOffer.ts` calls
`loadEmployedOffer(db, player.career.id, player.career.seasonId)` and returns:

```ts
interface EmployedOfferView extends JobOffer {
  // JobOffer: id, team (HubTeamSummary + conference + division), strengthRank, record, goal
  status: 'waiting' | 'taken';
  currentTeam: HubTeamSummary;
}
```

`getHub` returns `HubRead = HubSnapshot & { agenda: Agenda; employedOffer: EmployedOfferView | null }`;
`employedOffer` is read only when the season is in the playoffs and is `null` otherwise.

## Server Action

`packages/website/game/server/actions/employedOffer/answerEmployedOffer.ts`

```ts
const input = z.object({
  offerId: z.string().min(1),
  answer: z.enum(['accept', 'decline']),
});

export async function answerEmployedOffer(
  input: z.input<typeof schema>
): Promise<ActionResult<{ status: 'taken' | 'declined' }>>;
```

Built with `playerAction(schema, change, { name: 'answerEmployedOffer' })`, so the game flag, the
session, a fast-forwarding career (`career_busy`) and a dismissed career (`career_dismissed`) are
answered as for every other action. It calls `answerEmployedOffer` (league) and sends the event
(`events.md`). `refresh()` runs after it, so the Central and the screen re-read.

| Result                             | `ActionResult`                                                                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Taken                              | `{ ok: true, data: { status: 'taken' } }`                                                                                                          |
| Declined                           | `{ ok: true, data: { status: 'declined' } }`                                                                                                       |
| Not the career's own waiting offer | `{ ok: false, error: 'not_allowed', message: 'There is no open offer like that.' }` (the league's 409, which `playerAction` maps to `not_allowed`) |
| Invalid input                      | `{ ok: false, error: 'invalid_input', message }`                                                                                                   |
| No career                          | `{ ok: false, error: 'not_allowed', message: 'Choose a team first' }`                                                                              |

## Central block, `HqJobOffer`

`packages/website/game/components/hq/hqJobOffer/hqJobOffer.tsx`, props `{ offer: EmployedOfferView }`.
Placed in `HqContent` between the agenda card and the week card (`data-testid="hq-block"`); rendered
only when `employedOffer !== null`.

| State   | Shown                                                                                                                                                                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Waiting | header "Job offer" with the pill "Waiting" and the link "Offer details →" to `gamePaths.jobOffer`; the facts (below); the sentence "You keep coaching the {Nickname} until the season ends. Accepting moves you then; no answer lets the offer expire."; buttons "Take the job" (primary) and "Decline" (outline) |
| Taken   | the same header with the pill "Accepted"; the facts; the green line "You move to the {Full} when this season ends"; no buttons                                                                                                                                                                                    |

Facts, shared with the screen through `components/job/employedOfferFacts/employedOfferFacts.tsx`:
the team mark, `{Full}` and `{conference} {division} · fired their coach`, then `Roster`
(`rankLabel(strengthRank)`), `This season` (`W–L` or `W–L–T`, as the Fired screen's card), `Starts at`
(`JOB_START.NEW_TEAM`, 50) and the line "The owner would set the goal: {GOAL_LABELS[goal]}".

Buttons disable while the action runs; a refused answer shows its message in a `role="alert"` line
under the buttons, as the Fired screen does. "Offer details" sends `feature_used` with
`central.job_offer` through `trackEvent` on click.

## The screen, `JobOfferScreen`

`packages/website/game/screens/jobOfferScreen/jobOfferScreen.tsx`, props `{ offer: EmployedOfferView }`.

| State   | Shown                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Waiting | pill "Job offer"; title "The {Nickname} want you as their coach"; "They fired their coach after the regular season. Your {CurrentNickname} job is safe: you coach them until this season ends, and the move happens then. An offer you leave unanswered expires."; the facts; "Take the job" and "Decline"; "Declining changes nothing. Your trust meters and goal stay as they are, and you can keep playing the season." |
| Taken   | pill "Accepted"; title "You will coach the {Nickname}"; "Your answer is saved. The {CurrentNickname} finish this season with you."; the facts; the green line "You move to the {Full} when this season ends"; "Until then you stay with the {CurrentNickname} and play on. Every trust meter restarts at 50 with the {Nickname}."; link "Back to the Central"                                                              |

After "Decline" the screen goes to the Central (`router.replace(gamePaths.dashboard)`); after "Take the
job" it stays and shows the Taken state. At 400 px the two buttons stack and the three stats stay in
one row (`JobOfferPhone`).

## Agenda row

`packages/website/game/server/data/hub/agenda/employedOfferItem.ts`, an `AgendaRule` added to
`AGENDA_RULES` after `rosterCutItem` and before `jobItem`:

```ts
{
  kind: 'link',
  type: 'job_offer',
  title: `Job offer: ${offer.team.name}`,
  reason: 'They fired their coach. Answer before the season ends',
  tone: 'normal',
  cta: 'Offer',
  to: gamePaths.jobOffer,
  feature: 'central.job_offer',
}
```

Only for `status === 'waiting'`; `null` for a taken offer or no offer. `AgendaSource` gains
`employedOffer: EmployedOfferView | null`. The row is opened with the existing `AgendaLinkRow`, which
sends `agenda_item_opened` (`item: 'job_offer'`) and `feature_used` (`central.job_offer`).

## What the offer never does

- It never blocks `playerAction`, a game or advancing a week (FR-014): no code outside the Central and
  the screen reads it.
- It never marks the career dismissed (`verifyPlayer` is unchanged).
- It never changes the current team, trust or goal until the season is completed (FR-012, FR-013).
