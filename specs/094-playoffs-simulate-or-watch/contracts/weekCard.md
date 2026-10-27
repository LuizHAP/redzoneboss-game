# Contract: the week card's playoff choices

## `HubWeekCard.playoffChoices`

Optional `{ simulateRest: boolean; watch: boolean }`, computed by `playoffChoicesOf` in
`@endzone/league/domains/hub/playoffChoices`; `buildWeekCard` leaves the field out when the rule
answers `null`.

| Season and card                                           | Team                                           | `playoffChoicesOf`                     |
| --------------------------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| not `playoffs` (regular, completed)                       | any                                            | `null`                                 |
| `playoffs`, card not `weekDone` (`gameDay`, `inProgress`) | has a game this round                          | `null`                                 |
| `playoffs`, `weekDone`                                    | no seed (`missedPlayoffs`)                     | `{ simulateRest: true, watch: true }`  |
| `playoffs`, `weekDone`                                    | finish recorded (`eliminated`)                 | `{ simulateRest: true, watch: true }`  |
| `playoffs`, `weekDone`                                    | its game this round completed as a loss        | `{ simulateRest: true, watch: true }`  |
| `playoffs`, `weekDone`                                    | its game this round completed as a win         | `null`                                 |
| `playoffs`, `weekDone`                                    | bye as the 1 seed (no game, seed 1, no finish) | `{ simulateRest: false, watch: true }` |

`advance` keeps its meaning: the round-by-round button is still there whenever it is today.

## Card

- `weekDone` with `playoffChoices`: under the game played (or the off-week view), two buttons side by
  side, **Simulate the rest** (when `simulateRest`) and **Watch the games** (when `watch`), above the
  existing advance button. Both full width on a phone, stacked.
- While the shortcut runs: the simulate button shows "Playing the <round>..." and every button of
  the card is disabled.
- A shortcut failure: the existing failure block ("The playoffs did not finish advancing." and the
  error) with **Try again**, which continues the shortcut.
- **Watch the games** navigates to the round screen (`gamePaths.watchRound`, `/play/watch`), which
  opens the round with `watchRound`.
- Each press sends `feature_used` (`central.simulate_rest`, `central.watch_games`).

## Season complete

`HqContent` renders a **Playoff bracket** block (`SeasonBracket`, wrapping `BracketGrid`) when the
season is `completed` and the page read the bracket. It is a full-width band under the three
columns (the bracket is too wide for one), scrolls sideways inside itself on a phone, and
highlights the player's team as on Schedule.
