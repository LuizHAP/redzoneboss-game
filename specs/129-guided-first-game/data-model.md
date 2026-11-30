# Data Model: Guided First Game

## 1. The account's trail state (server)

Table `users` (`packages/database/src/schema/users.ts`), one new column:

| Column        | Type   | Null     | Default | Check                                  |
| ------------- | ------ | -------- | ------- | -------------------------------------- |
| `guided_game` | `text` | not null | `'due'` | `IN ('due', 'replay', 'done')` (named) |

Drizzle:

```ts
export const GUIDED_GAME_STATES = ['due', 'replay', 'done'] as const;
export type GuidedGameState = (typeof GUIDED_GAME_STATES)[number];

// in the users columns, after showInRanking
guidedGame: (text('guided_game', { enum: GUIDED_GAME_STATES }).notNull().default('due'),
  // users gains a table callback for the check
  (table) => ({
    guidedGameCheck: enumCheck('users_guided_game_check', table.guidedGame, GUIDED_GAME_STATES),
  }));
```

### States

| State    | Meaning                                                     | Next live game of the account           |
| -------- | ----------------------------------------------------------- | --------------------------------------- |
| `due`    | never finished or skipped (new accounts start here)         | shows the trail, events `replay: false` |
| `replay` | finished or skipped before, then Rever in Help              | shows the trail, events `replay: true`  |
| `done`   | finished (Jogar) or skipped (Pular, ESC); existing accounts | shows nothing                           |

### Transitions

| From            | Event                                          | To       | Written by                                 |
| --------------- | ---------------------------------------------- | -------- | ------------------------------------------ |
| (sign-up)       | `on_auth_user_created` inserts the `users` row | `due`    | the column default                         |
| `due`, `replay` | Jogar on step 4, Pular, ESC                    | `done`   | `finishGuidedGame()`                       |
| `done`          | Rever on the Help screen                       | `replay` | `replayGuidedGame()`                       |
| `due`, `replay` | Rever on the Help screen                       | same     | `replayGuidedGame()` (no row changes)      |
| any             | leaving the page with the trail open           | same     | nothing (FR-011)                           |
| any             | a failed `finishGuidedGame()`                  | same     | nothing; the trail may show again (FR-010) |
| `done`          | `finishGuidedGame()` again (a second tab)      | `done`   | `finishGuidedGame()` (idempotent)          |

Restarting a career, a dismissal, a new season: no change (the state is the account's).

### Migration

Generated with `yarn workspace @endzone/tools run db:generate --name guided_first_game`, then one
statement appended by hand, as `20261025142524_signup_counted_at.sql` does. Expected file
`supabase/migrations/<timestamp>_guided_first_game.sql`, newer than
`20261128135413_account_signup_origin.sql`:

```sql
ALTER TABLE "users" ADD COLUMN "guided_game" text DEFAULT 'due' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_guided_game_check" CHECK ("users"."guided_game" IN ('due', 'replay', 'done'));--> statement-breakpoint
-- Accounts made before the guided first game have played already; they can still ask for it in Help.
UPDATE "users" SET "guided_game" = 'done';
```

drizzle-kit's exact text for the constraint may differ in spacing; what matters is that the column,
the check and the `UPDATE` are there, in this order, and that `meta/_journal.json` and the new
`meta/<timestamp>_snapshot.json` come from the same generation. Every statement runs inside one
transaction (`docs/DATABASE_MIGRATIONS.md` rule 3). On the real project, the deployment applies the
file before the site that reads the column is published.

### Untouched

`user_settings.has_completed_tutorial`, `tutorial_progress` and `last_tutorial_step` stay in the
schema and the database; after this change no app code reads or writes them. Dropping them is a
later release (constitution V). `G/server/testing/twoPlayersForTest.ts` keeps writing them as test
data for the settings tests.

## 2. What the live game page receives

`G/server/data/games/types.ts`:

```ts
export interface GamePage {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  stadium: ScheduleStadium;
  userTeamId: string;
  initialization: GameInitialization;
  guidedGame: GuidedGameState;
}

export interface WatchGamePage extends Omit<GamePage, 'userTeamId' | 'guidedGame'> { … }
```

`G/components/liveGameUi/types.ts`: `LiveGameBroadcastProps` gains `guidedGame?: GuidedGameState`.
Absent means "never show" (the watched game).

## 3. The steps (static, in the browser)

`G/lib/guidedGame/guidedGameSteps.ts`, typed in `G/lib/guidedGame/types.ts`:

```ts
export type GuidedGameStepId = 'snap' | 'play_call' | 'fourth_down' | 'speed';

export interface GuidedGameStep {
  id: GuidedGameStepId; // also the `data-guided-game-target` value and the events' `step`
  title: string;
  text: string;
}

export const GUIDED_GAME_ID = 'first_game';
export const GUIDED_GAME_TARGET = 'data-guided-game-target';
export const GUIDED_GAME_STEPS: readonly GuidedGameStep[]; // 4 entries, order of FR-005
```

| `step_number` | `id`          | Lit element                                 |
| ------------- | ------------- | ------------------------------------------- |
| 1             | `snap`        | PLAY/PAUSE button (`broadcastControls.tsx`) |
| 2             | `play_call`   | caption chip and text (`playCaption.tsx`)   |
| 3             | `fourth_down` | `down-chip` (`scoreboardClock.tsx`)         |
| 4             | `speed`       | the speed button (`broadcastControls.tsx`)  |

Titles and texts: `contracts/copy.md`.

## 4. A showing (in the browser, per page)

Held by `useGuidedFirstGame` (`G/hooks/useGuidedFirstGame/`):

| Field                | Type                    | Notes                                                                      |
| -------------------- | ----------------------- | -------------------------------------------------------------------------- |
| `phase`              | `'pending' \| 'closed'` | `pending` when the page's `guidedGame` is `due` or `replay`, else `closed` |
| `index`              | `0..3`                  | the step on screen; Próximo +1, Voltar −1                                  |
| `shownRef`           | `boolean`               | `tutorial_shown` already sent in this showing                              |
| `completedRef`       | `Set<number>`           | step numbers already sent as `tutorial_step_completed`                     |
| `replay`             | `boolean`               | `guidedGame === 'replay'`                                                  |
| `startsWithCeremony` | `boolean`               | `initialization.liveGame === null`; decides the resume on close            |

Derived:

- `holdFirstSnap = phase === 'pending'` (to `useCoinTossCeremony`).
- `open = phase === 'pending' && ceremonyPhase === 'none' && isPlaying && gameState?.phase !== 'game_over' && !openedFinished`
  (to the overlay and to the keyboard handler as `guideOpen`).

A showing ends with Jogar or Pular/ESC (`phase` becomes `closed`, the save is sent, the game resumes
when `startsWithCeremony`), or with leaving the page (nothing is sent or saved). Nothing of it is
stored in the browser.

## 5. Events and features

`W/lib/analytics/tutorialEventProperties.ts` gains `replay: boolean` on all three events; the
catalog entries lose `offDashboard`. `W/lib/analytics/featureCatalog.ts` gains
`header.help_link` and `help.guided_game_replay`. Exact properties and triggers:
`contracts/events.md`.
