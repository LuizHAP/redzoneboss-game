# Contract: Events

Each event is one entry in `packages/website/lib/analytics/eventProperties.ts` (its properties)
and one in `eventCatalog.ts` (its source, description and, when no chart reads it, its
`offDashboard` reason). None carries an email, a name, a username, a full address or an IP
(FR-019). Tests assert each event's properties with `toEqual`, so a stray key fails them.

## `play_called` (server, new)

Sender: `game/server/actions/games/playSnap.ts`, through `captureServerEvent(player, ...)`, after
the response. It is sent when `!played.replayed`.

```ts
play_called: {
  game_id: string; // games.id of the player's live game
  week: number; // the game's week (currentWeekGame)
  play_type: string; // played.play.playType, the recorded type (research.md R5)
  first_of_game: boolean; // played.firstOfGame: true for exactly one play per game
}
```

Catalog: `{ source: 'server', description: "A play ran in the player's own live game, the first
one of the game marked" }`. Charted in the funnel (`first_of_game: true`).

Not sent by: `kickoff.ts`, `watchSnap`, `finishGame` (simulate the rest and instant speed), a
replayed answer, a refused or stale snap, or a snap that throws "Game is over".

## `session_ended` (browser, new)

Sender: `game/lib/analytics/playSession/playSessionStore.ts` through
`trackEvent('session_ended', properties, { sendInstantly: true })` on a leave, and without the
option on an idle end.

```ts
session_ended: {
  duration_seconds: number; // whole seconds, start to leave or start to last activity
  games_started: number;
  games_finished: number;
  last_screen: PlayScreen; // 'entry' | a top-level /play screen | 'other' (research.md R8)
}
```

`PlayScreen` is the union of `PLAY_SCREENS` (a `const` list of the top-level `/play` folders),
`'entry'` and `'other'`, exported from `lib/analytics/playScreens.ts`. `eventProperties.ts` imports
the type the way it already imports `FeatureName`, and `lastScreenOf` in the game reads the list.

Catalog: `{ source: 'browser', description: 'A visit to the game ended, by leaving or after 30
minutes idle: how long it lasted, the games started and finished, the last screen' }`. Charted
(median duration, sessions by last screen).

At most one per session.

## `account_created` (server, extended)

Sender: unchanged, `verifyPlayer` on the request that counts the account.

```ts
account_created: { method: SignInMethod } & AccountOriginProperties;

// lib/analytics/eventProperties.ts
export interface AccountOriginProperties {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer_domain: string | null;
}
```

All four are always present. Each is `null` while the switch is off, with GPC, or when the
browser kept no origin. With the switch on they equal the four `signup_*` columns written by the
same request. The catalog description becomes "A game account was created, with the first
visit's origin when one was kept".

## `tutorial_shown`, `tutorial_step_completed`, `tutorial_skipped` (browser, defined only)

Types in `lib/analytics/tutorialEventProperties.ts`, spread into `BrowserEventProperties`:

```ts
export interface TutorialEventProperties {
  tutorial_shown: { tutorial: string };
  tutorial_step_completed: {
    tutorial: string;
    step: string;
    step_number: number; // from 1
    steps_total: number;
  };
  tutorial_skipped: { tutorial: string; step: string; step_number: number };
}
```

Catalog entries (`source: 'browser'`) with descriptions, each with
`offDashboard: 'The tutorial is disabled; RED-129 sends this event and adds its chart'`. No code
sends them in this change (US5, FR-020).

## Unchanged

`newsletter_signup` still sends `email` and `name`. It is out of scope (spec Assumptions) and
flagged for the owner. `game_started`, `game_finished` and every other event keep their shapes.
