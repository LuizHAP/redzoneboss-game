# Contract: Roster Injuries and Injured Reserve

What the Roster page receives, what the modal shows, and what the status action accepts or refuses.
Design: the boards "Roster · lesões", "Roster · jogador lesionado" and "Roster · lesões (phone)".

## Page data (`game/server/data/roster/getRoster.ts`)

`getRoster(player)` returns, besides `roster` and `rosterCounts`:

```ts
injuries: Record<string, OpenInjury>; // by player id, the coach's team only; see data-model.md
currentWeek: number;
```

`RosterScreen` props (`game/screens/rosterScreen/types.ts`) gain `injuries` and `currentWeek`, passed
to `PlayerTable`, `PlayerGrid` and `PlayerDetailsModal`.

## Marks on the list and the grid

- A hurt player's row (`playerTable`) and card (`playerGrid`) show an injury chip after the status
  chip, `Out · {n} wk(s)` (`Out · 1 wk`, `Out · 5 wks`) or `Out · season`, in the red of the IR chip
  (`PlayerStatusChip`'s tone). New component `injuryChip` in `components/roster/injuryChip/`.
- A hurt player on the active roster keeps the green Active chip; the IR tab and its count are unchanged.
- Accessible name: `Out for 5 weeks` / `Out for the season`.

## The modal (`playerDetailsModal`)

For a hurt player, an "Injury" section (`playerInjurySection`, after the existing sections) with rows:

| Row           | Value                                 |
| ------------- | ------------------------------------- |
| Injury        | the name, capitalized ("Hamstring")   |
| Weeks left    | `{n}`, or "Out for the season"        |
| Expected back | `Week {returnWeek}`, or "Next season" |

- The header carries the same chip. Opening the modal of a hurt player sends `feature_used`
  `roster.injured_player`.
- **Place on IR** is offered (`playerActionOptions`) only when the player has an open injury and is
  active or inactive, with the hint "Injured for {n} more weeks: Place on IR is available." For a
  healthy player the option is not in the list (US3 scenario 2).
- **Activate** on an IR player with an open injury, or with fewer than 4 weeks on IR, is shown and,
  when clicked, the action's refusal is shown in a `role="alert"` line:
  "Can't activate yet: 3 weeks left on the injury." or "Can't activate yet: 2 more weeks on IR."

## Status action (`setPlayerStatus`, `game/server/actions/roster/setPlayerStatus.ts`)

Input unchanged (`{ playerId, status }`). New refusals, from
`RosterValidationService.validateRosterEligibility` (400, `RosterValidationError`):

| Move                                                        | Refused when                                        | Message                                                    |
| ----------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------- |
| any status to `injured_reserve`                             | the player has no open injury and is not already IR | `Only an injured player can be placed on injured reserve.` |
| `injured_reserve` to `active`, `inactive`, `practice_squad` | his injury of this season is open                   | `Can't activate yet: {n} week(s) left on the injury.`      |
| the same                                                    | `currentWeek - ir_week < 4`                         | `Can't activate yet: {n} more week(s) on IR.`              |

An accepted move to IR sets `injuries.ir_week`. A player on IR with no injury row, or a healed one past
4 weeks, moves as before. The result adds nothing; the screen refreshes as today.

`roster_status_changed` sends `{ status, position, injured }`.

## Copy (English only; the game has no other locale)

`Out · {n} wk`, `Out · {n} wks`, `Out · season`, `Injury`, `Weeks left`, `Expected back`,
`Week {n}`, `Out for the season`, `Next season`, the two refusals above, the IR hint above.
