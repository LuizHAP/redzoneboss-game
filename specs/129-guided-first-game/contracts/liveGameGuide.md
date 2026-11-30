# Contract: the trail on the live game screen

`G/` is `packages/website/game/`. Route: `/play/game/<gameId>` only.

## Props

| Where                                                         | Change                                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `LiveGameScreen` (`G/screens/liveGameScreen/`)                | passes `guidedGame={page.guidedGame}` to `LiveGameBroadcast` (kept first props) |
| `LiveGameBroadcastProps` (`G/components/liveGameUi/types.ts`) | `guidedGame?: GuidedGameState`; absent on the watched game                      |
| `WatchScreen`                                                 | unchanged: passes no `guidedGame`                                               |

## Engine: a held start

`G/lib/gamePlay/types.ts`:

```ts
proceedToGamePlay: (options?: { held?: boolean }) => void;
```

`G/lib/gamePlay/useGameEngine.ts`, `proceedToGamePlay`:

- no options: unchanged (starts running and schedules the first snap).
- `{ held: true }`: same state as today except `isPaused: true`, written to `stateRef` and to
  `setState`, and `scheduleNextPlay()` is not called. No event is sent.
- The game then runs on `resumeGame()` exactly as after a player's own pause.

## Ceremony

`G/hooks/useCoinTossCeremony/types.ts`: `UseCoinTossCeremonyParams` gains `holdFirstSnap: boolean`.
On `kickoff_result`, `proceedToGamePlay(holdFirstSnap ? { held: true } : undefined)`.

## Keyboard

`G/hooks/useGameKeyboardShortcuts/types.ts`: `UseGameKeyboardShortcutsParams` gains
`guideOpen: boolean` (so `GameKeyDownParams` has it too). `createGameKeyDownHandler` returns
before anything else when `guideOpen` is true: no `preventDefault`, no pause, no modal, no
fullscreen, no decision.

While the trail is open, `useGuidedGameKeys` (`G/hooks/useGuidedGameKeys/`) listens on `window`:

| Key            | Action                                              |
| -------------- | --------------------------------------------------- |
| Escape         | Pular (`preventDefault`)                            |
| Tab, Shift+Tab | stays inside the card (wraps first and last button) |
| Enter, Space   | native click of the focused card button             |
| anything else  | nothing                                             |

## The trail's hook

`G/hooks/useGuidedFirstGame/useGuidedFirstGame.ts`

```ts
export function useGuidedFirstGame(params: {
  guidedGame: GuidedGameState | undefined;
  startsWithCeremony: boolean;
  ceremonyPhase: CeremonyPhase;
  isPlaying: boolean;
  isGameOver: boolean;
  openedFinished: boolean;
  resumeGame: () => void;
}): {
  holdFirstSnap: boolean;
  open: boolean;
  stepNumber: number; // 1..4
  next: () => void; // Próximo, or Jogar on step 4
  back: () => void; // Voltar
  skip: () => void; // Pular, ESC
};
```

- `holdFirstSnap` is true while the trail is pending; `open` adds "the game is in play"
  (`data-model.md` 4).
- `next` on step 4 and `skip` close the trail: the trail disappears, `resumeGame()` runs when
  `startsWithCeremony`, then `finishGuidedGame()` is called and not awaited; its failure is
  ignored.
- Events: `contracts/events.md`.

`useLiveGameBroadcast` calls it, passes `holdFirstSnap` to `useCoinTossCeremony` and `open` to
`useGameKeyboardShortcuts` as `guideOpen`, and returns it as `guide`. `LiveGameBroadcastInner`
renders `<GuidedGameOverlay … />` when `guide.open`.

## Target attributes

| Value         | Element                                                                | File                    |
| ------------- | ---------------------------------------------------------------------- | ----------------------- |
| `snap`        | the PLAY/PAUSE `<button>`                                              | `broadcastControls.tsx` |
| `play_call`   | the team chip `<span>`, the caption `<p>`, the empty placeholder `<p>` | `playCaption.tsx`       |
| `fourth_down` | the `down-chip` `<div>`                                                | `scoreboardClock.tsx`   |
| `speed`       | the speed `<button>`                                                   | `broadcastControls.tsx` |

Attribute name `data-guided-game-target` (`GUIDED_GAME_TARGET`). The lit area is the union of the
rectangles of every element carrying the step's value. No other markup, class or test id changes.

## The overlay

`G/components/guidedGame/guidedGameOverlay/guidedGameOverlay.tsx`

```ts
interface GuidedGameOverlayProps {
  step: GuidedGameStep;
  stepNumber: number; // 1..4
  stepsTotal: number; // 4
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}
```

Renders, inside the broadcast's root (so the `--bc-*` colours apply), `position: fixed`, above the
header:

- a full-screen transparent layer that takes every pointer event (nothing under it can be tapped);
- the dim with the outline around the lit area (`research.md` R5), or a plain dim when missing;
- the card (`GuidedGameCard`), placed by `cardPlacement.ts`, with an arrow toward the lit area.

`GuidedGameCard` (`components/guidedGameCard/guidedGameCard.tsx`):

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` the title, `aria-describedby` the text;
- header: "`n` de 4" (red, uppercase) and four dots (the current one 16 px wide, red);
- `<h2>` title, `<p>` text;
- buttons, left to right: Pular (secondary), a spacer, Voltar (secondary, from step 2), Próximo or
  Jogar on step 4 (primary, red, min width 96 px); every button at least 44 px tall;
- focus on the primary button on open; on close, focus returns to what had it before.

`cardPlacement.ts`:

```ts
export function cardPlacement(input: {
  target: { top: number; left: number; width: number; height: number } | null;
  card: { height: number };
  viewport: { width: number; height: number };
}): {
  top: number;
  left: number;
  width: number;
  arrowLeft: number | null;
  side: 'below' | 'above' | 'centre';
};
```

Rules in `research.md` R7. Card width `viewport.width - 24` below 640 px (the phone boards: 366 at 390) and 360 from 640 up. `top` is clamped to the viewport's 12 px margins in every case, so a lit
element scrolled out of view never takes the card's buttons with it.

While the overlay is open the page does not scroll: `useScrollLock` sets `overflow: hidden` on the
document element (scrolling from code, `scrollIntoView`, still works), the overlay root is
`touch-none overscroll-contain`, and `useGuidedGameKeys` stops Space, PageUp, PageDown, the up and
down arrows, Home and End, except Space on a card button, which keeps its native click. The card
is placed again on `resize` and `orientationchange`.

`useGuidedTarget(stepId)` (`G/hooks/useGuidedTarget/`): finds the elements, scrolls the first into
view (`block: 'center'`, `smooth` unless reduced motion), returns the union rectangle or `null`,
and re-measures on scroll, resize and the next animation frame.
