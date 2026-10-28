# Contract: the recap address and the dialog

## Address

| Address                             | Who builds it                                                                              | Recap                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------ |
| `/play/dashboard?recap=N`           | the Central, after its Advance closed week `N`                                             | yes, if `N` passes research D2 |
| `/play/dashboard?recap=N&from=game` | the live game's final continue, after its advance closed week `N`                          | same                           |
| `/play/dashboard`                   | everything else (failed advance, game opened finished, Simulate rest, Watch, season start) | no                             |

- `recap` is parsed like the schedule's `week` (`createGameSchema.shape.week`); anything else is
  ignored and the Central opens without a recap and without an error.
- `from` is read only for the event's `via` (`game` → `live_game`, absent → `card`).
- Closing the dialog removes both from the address without a server render.

## Snapshot

`HubSnapshot.recap` (data-model.md) is filled only by the dashboard page; every other page's
snapshot has `recap: null`.

## Dialog

- Opens when `snapshot.recap` is set and that week has not been closed in this visit.
- Title: research D5. Team line first; then the other games.
- CONTINUE, Escape and a click outside all close it the same way.
- On open: `trackEvent('week_recap_viewed', …)` once (research D6).

## Event

`week_recap_viewed` (browser), properties in research D6; catalogued in `eventProperties.ts`
(browser), `eventCatalog.ts` (`source: 'browser'`) and charted on the engagement dashboard.
