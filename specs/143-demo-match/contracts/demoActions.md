# Contract: the demo's server actions

Four `'use server'` actions in `packages/website/game/server/actions/demo/`, each built by
`demoAction` (`demoAction.ts`). None needs a session; none touches the database; none refreshes the
page. They answer the same `ActionResult<Data>` the live game's actions answer
(`game/server/actions/types.ts`), with no new error code.

## `demoAction(schema, change, options)`

Per call, in this order:

1. `demoGate()`: open when the `demo` flag is on, or when it is off and the caller is an admin
   (`verifyAdmin()`, read only in the closed case). Closed answers `{ ok: false, error:
'game_closed', message: DEMO_CLOSED }`.
2. `schema.safeParse(input)`; a failure answers `{ ok: false, error: 'invalid_input', message }`
   with no engine run. The situation is parsed by `demoSituationSchema` (data-model section 2).
3. `change(input, { address })`; the address is `demoClientAddress()`.
4. A thrown `ActionRefusal` is its failure; `liveChange` maps the engine's "Game is over" and
   "Game is already completed" to `game_over` and "Game has already kicked off" to `not_allowed`;
   any other error is `{ ok: false, error: 'failed' }` and is logged.
5. One line per answer for the function logs, as `playerAction` writes:
   `[demo-action] {"action","ms","outcome"}` (no address, no id).

## `startDemo()`

Input: none (`z.undefined()`).

Does: takes one start from the address (`takeStart`, 10 an hour), draws `demo-<uuid>`, builds
`initialDemoSituation(gameId)`.

```ts
// Output
interface StartedDemo {
  gameId: string; // demo-<uuid>
  situation: Situation; // before the kickoff: quarter 1, 15:00, 0-0
}
```

Refusals: `not_allowed` with `DEMO_TOO_MANY` when the address has started 10 demos this hour;
`game_closed` with `DEMO_CLOSED`.

## `demoKickoff(input)`

```ts
interface DemoKickoffInput {
  gameId: string; // ^demo-<uuid>$
  situation: Situation; // as startDemo answered it
  receivingTeam: 'home' | 'away';
  snap?: number; // 0 to 120; default situation.playCount
}
```

Does: `snapsLeft(address) > 0`, `DemoGameFacade.playOpeningKickoff`, charges 1 snap.

```ts
// Output: what executeLiveOpeningKickoff answers, plus the new situation
interface DemoKickedOff {
  kickoff: LiveKickoff;
  gameState: LiveGameStateView;
  nextSnap: number; // snap + 1
  week: []; // a demo has no week
  replayed: false;
  situation: Situation;
}
```

Refusals: `not_allowed` when the game has already kicked off.

## `demoSnap(input)`

```ts
interface DemoSnapInput {
  gameId: string;
  situation: Situation;
  playType: 'auto' | 'punt' | 'field_goal'; // what the client sends (`SnapRequest`); run, pass and the rest are refused
  tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it';
  snap?: number; // 0 to 120; default situation.playCount
}
```

Does: refuses `situation.playCount >= 120` or `snap >= 120` (`not_allowed`, `DEMO_CAP`); refuses
with `DEMO_TOO_MANY_SNAPS` when the address has no snaps left; `DemoGameFacade.playOneSnap`; charges
1 snap.

```ts
// Output: what executeLivePlay answers, plus the new situation
interface DemoPlayed {
  play: LivePlayView;
  followUps: FollowUpPlayView[];
  gameState: LiveGameStateView; // isCompleted true on the quarter's last play
  week: [];
  nextDown: {
    down: number;
    distance: number;
    yardLine: number;
    possession: 'home' | 'away';
    fieldPosition?: string;
  };
  nextSnap: number;
  replayed: false;
  firstOfGame: boolean;
  situation: Situation;
}
```

A situation with `isCompleted: true` answers `game_over`. The same `situation` and `snap` always
give the same `play` (FR-011).

## `demoFinish(input)`

```ts
interface DemoFinishInput {
  gameId: string;
  situation: Situation;
  snap?: number; // default situation.playCount
}
```

Does: plays every remaining play with the computer calling them (`'auto'`), each seeded by its snap
number, until the game completes or `DEMO_MAX_SNAPS` plays have been played, at most the address's
snaps left; charges the plays played.

```ts
// Output: what finishLiveGame answers, with no box score, plus the new situation
interface DemoFinished {
  gameState: LiveGameStateView;
  nextSnap: number;
  finishedNow: boolean; // false when the situation was already complete
  injuries: [];
  boxScore: null; // the browser keeps the stats it counted
  situation: Situation;
}
```

## Messages (`G/server/demo/demoMessages.ts`, text in `copy.md`)

| Constant              | Used for                         |
| --------------------- | -------------------------------- |
| `DEMO_CLOSED`         | the gate is closed               |
| `DEMO_TOO_MANY`       | the address started its 10 demos |
| `DEMO_TOO_MANY_SNAPS` | the address used its snap budget |
| `DEMO_CAP`            | the demo reached its cap         |
| `DEMO_INVALID`        | `invalid_input`                  |

## What the actions never do

Import `@game/server/db/database`, call `getDatabase`, write a row or read one (the flag's REST read
in `demoAvailability.ts` is the one read, cached for 15 s), send a PostHog event, or read the
player's session unless the flag is off.
