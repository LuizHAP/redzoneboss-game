# Contract: the account's guided game state on the server

`G/` is `packages/website/game/`.

## Reading: the live game page

`G/server/data/guidedGame/readGuidedGame.ts`

```ts
import 'server-only';

export async function readGuidedGame(userId: string): Promise<GuidedGameState>;
```

- One query: `select guided_game from users where id = $1`.
- A missing row answers `'done'` (never shows a trail to an account the page cannot read; the
  page has already required a player, so this only guards a race with account deletion).

`G/server/data/games/getGamePage.ts` adds `readGuidedGame(player.userId)` to its `Promise.all` and
returns it as `guidedGame` (`GamePage`, `data-model.md` 2). `getWatchGamePage` is unchanged and its
type omits the field.

Route: `GET /play/game/<gameId>` (`app/play/game/[gameId]/page.tsx`, unchanged) renders
`LiveGameScreen` with `{ gameId, ...page }`, so `guidedGame` reaches the screen with no page change.

## Writing: two Server Actions

Both in `G/server/actions/me/`, `'use server'`, built with `playerAction` (session, game-closed,
career-busy and career-dismissed rules unchanged), input `undefined`, `refreshes: false`.

### `finishGuidedGame(): Promise<ActionResult<null>>`

File `finishGuidedGame.ts`, action name `finishGuidedGame`.

- `update users set guided_game = 'done' where id = <the signed-in account>`.
- Answers `{ ok: true, data: null }`, also when the row was already `done`.
- Refusals as every `playerAction`: `not_signed_in`, `game_closed`, `career_busy`,
  `career_dismissed`, `failed`. The browser ignores every refusal (FR-010).
- Called by the live game when the trail ends with Jogar, Pular or ESC. Never awaited before the
  game resumes.

### `replayGuidedGame(): Promise<ActionResult<null>>`

File `replayGuidedGame.ts`, action name `replayGuidedGame`.

- `update users set guided_game = 'replay' where id = <the signed-in account> and guided_game = 'done'`.
- An account that is `due` or `replay` is not changed; the answer is still `{ ok: true, data: null }`
  (its next live game shows the trail either way).
- Refusals as above. The Help card shows "Não deu certo. Tente de novo." for any `ok: false` or a
  thrown error.

Neither action sends a server event (`contracts/events.md`). Neither touches `user_settings`.

## Removed

`G/server/actions/me/resetTutorial.ts` and `resetTutorial.test.ts` (FR-018). Nothing else calls
them once `G/lib/onboarding.tsx` is gone.
