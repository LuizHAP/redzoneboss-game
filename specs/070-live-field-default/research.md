# Research: The Live Field Shows by Default, and the Game Remembers the Coach's Choice

Facts are from main at 87e0e27 on 2026-10-15. The owner took the proposed answers on 2026-10-15
("Pode ser o recomendado"): the choice is kept in the browser, one choice for every game.

## D1. Where the field's visibility lives today

- `game/hooks/useLiveGameBroadcast/useBroadcastUiState.ts:34` holds `showField` in
  `React.useState(false)`; `liveGameBroadcast.tsx:48` toggles it from the live bar's eye button
  (`broadcastHeader.tsx`, "Show field" / "Hide field"), and `gameFieldSection.tsx:50` draws the field
  only when `ceremonyPhase === 'none' && showField`. Before the coin toss and kickoff end, the slot
  shows "Game Starting Soon", whatever `showField` holds.
- The play replays (`HighlightReplay`, with the TOUCHDOWN label) are drawn inside
  `FieldVisualization`, so a hidden field hides them too.
- Nothing saves the choice: each mount of the live page starts hidden.

## D2. Keep the choice in the browser

- **Decision**: a small module next to the hook, `liveFieldPreference.ts`, with
  `readShowLiveField()` and `saveShowLiveField(show)`, over `localStorage` key `redzone.liveField`.
  - Hidden is stored as `"hidden"`; showing removes the key. Any other value, or no value, reads as
    shown (FR-001, FR-003).
  - Both functions catch storage errors: a read error reads as shown, a write error is dropped, so a
    private window or blocked site data never breaks the page (FR-004).
- `useBroadcastUiState` starts `showField` from `readShowLiveField` (a lazy initial state) and its
  `setShowField(show)` sets the state and saves the choice. Its signature and the callers stay as
  they are.
- **Rationale**: the owner's answer 1. The game renders only in the browser (`gameShell.tsx`, client
  only), so reading storage during the first render has no server mismatch. The theme is kept the
  same way (next-themes). The hook's docblock already calls this state "per-screen chrome", not game
  state.
- **Alternatives considered**:
  - A `user_settings` column: follows the coach to another device, but needs a migration, the
    settings API and the shared schema for a screen toggle. Not chosen.
  - A "shown" value stored too: storing only "hidden" keeps the default in one place, the code.

## D3. One choice for every game

- **Decision**: one key, not one per game id (the owner's answer 2). The last choice wins, also
  across tabs on their next mount.

## D4. Tests

- **The live page** (`liveGameBroadcast.test.tsx`, new block "the live field"), with the real hook
  and the contexts mocked as in the rest of the file, `ceremonyPhase: 'none'`:
  - a coach who never hid it sees the field ("Ball at") and the button reads "Hide field";
  - hide, unmount, mount again: the field stays hidden and the button reads "Show field";
  - hide, show, unmount, mount again: the field shows;
  - with `localStorage` throwing on read and write: the field shows, the button still hides it, and
    no error escapes the click (a `window` error listener).
- **The module** (`liveFieldPreference.test.ts`): a value it didn't write reads as shown; it reads
  back what it saved.
- On today's code the four page tests fail (the field starts hidden). Each part of the change taken
  back on its own fails at least one test (T008 in `tasks.md`).

## D5. Out of scope

- The account's settings and the profile page; the coin toss and kickoff screens; the mute and
  fullscreen toggles; the field's look and the replays.
