# Contract: the `setAggressiveness` Server Action

File: `packages/website/game/server/actions/games/setAggressiveness.ts` (`'use server'`, built with `playerAction`, named `setAggressiveness`, `refreshes: false`). It saves the coach's choice for the signed-in player's own live game (FR-019).

## Input

```ts
{
  gameId: string;                                          // min length 1
  choice: 'auto' | 'conservative' | 'balanced' | 'aggressive';
  snap?: number;                                           // int >= 0: the next snap the client holds
}
```

## Success

```ts
{ ok: true, data: { aggressiveness: GameLevelsView; appliesFromNextPlay: boolean } }
```

- `aggressiveness`: both teams' level in force and whether fixed, after the change (`gameLevelsView`). The opponent's entry is whatever it was.
- `appliesFromNextPlay`: `true` when the saved live game's snap is ahead of the `snap` the client sent, that is, the server already called the play the client has not yet shown. That play keeps the level it was called with; the menu says the new level starts "a partir da próxima jogada" (FR-020). `false` when `snap` is absent or equal.

## Refusals (the old level stays; the screen says why in Portuguese)

| Case                                           | Answer                                           |
| ---------------------------------------------- | ------------------------------------------------ |
| not signed in, game closed                     | `not_signed_in`, `game_closed` (as every action) |
| `choice` is not one of the four values         | `invalid_input`                                  |
| the game is not the player's team's game       | `not_allowed` ("That game is not your team's")   |
| the game is not this week's (and not finished) | `not_allowed`                                    |
| the game is finished                           | `game_over`                                      |
| the game has not kicked off (no live row)      | `not_allowed` ("Game has not kicked off")        |

A friends-league game against a club held by another member is refused by `teamGame` before this action runs (`human_game_live`).

## Effects

- Writes `situation.coachLevels[side]` (or removes it for `auto`) in one transaction under the game's row lock (`lockLiveGame`), through `saveSituation`. `snap`, `answer` and `rosters` are untouched; the snap number does not change, so a snap the client already asked for stays valid.
- Never writes the opponent's side.
- Sends no server event. The browser sends `live_aggressiveness_changed` when this answers `ok` (see analyticsEvents.md).

## Ordering

Two calls for the same game are applied in the order they take the lock. The client applies only the answer of its latest request.

## Tests (fail without the change)

`setAggressiveness.test.ts` covers: each refusal; an accepted change visible in a reopened `readLiveState`; the opponent's side untouched; `appliesFromNextPlay` both ways; the choice kept after `finishGame`.
