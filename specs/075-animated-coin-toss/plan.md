# Implementation Plan: The Coin Toss on the Field, With Both Teams' Coin

**Branch**: `lpansarini/red-75-cara-ou-coroa-animado-no-campo-com-a-moeda-dos-dois-times` |
**Date**: 2026-10-22 | **Spec**: [spec.md](spec.md)

## Summary

The ceremony moves from two windows with buttons (`coinTossModal`, then `kickoffModal` with
"Start Game") onto the field card, and runs by itself. The engine's ceremony steps stay as they are
(`handleCoinTossChoices` → `proceedToKickoff` → server kickoff → `proceedToGamePlay`); what changes
is who calls them and what the field shows meanwhile.

- `game/lib/gamePlay/coinToss.ts`: `drawnCoinToss` draws the toss (heads is the home face) with the
  winner deferring, in the engine's user-relative terms; the ceremony's times: the coin flies
  2.4 s, its result is read 1.6 s, and with reduced motion the result stays 2.0 s.
- `game/hooks/useCoinTossCeremony`: when a game opens on the toss, draws it; once the coin has
  landed and been read, asks for the opening kickoff; when the kickoff is in, starts the plays.
  Called from `useLiveGameBroadcast`.
- `game/components/liveGameUi/coinTossScene`: the coin on the field, its two faces (`coinFace`: the
  team's logo on a gold rim, or its abbreviation on its colors), the tumble over a shrinking
  shadow with "The coin is in the air", then "IND wins the toss and defers" and "GB will receive".
  Reduced motion shows the result with no flight. It replaces the field card's "Game Starting
  Soon" placeholder for every ceremony phase.
- Gone: `coinTossModal`, `kickoffModal`, `gameCeremonyModals`, and the ceremony props of
  `broadcastOverlays`.

The opening kickoff's RED-74 replay runs on the field once the ceremony ends, as before, and the
first snap still waits for it (`useGameEngineReplayPause.test.ts`).

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js 16.1
**Testing**: Vitest project `game` (`yarn workspace @endzone/website run test`)
**Constraints**: components ≤ 200 lines; reduced motion read with `usePrefersReducedMotion`

## Constitution Check

- Each behaviour has a test that fails with its code reverted (tasks T002–T005).
- No server change: the toss stays on the client (spec, Assumptions).

## Project Structure

```text
packages/website/game/
├── lib/gamePlay/coinToss.ts
├── hooks/useCoinTossCeremony/{useCoinTossCeremony.ts,types.ts,useCoinTossCeremony.test.ts}
├── components/liveGameUi/coinTossScene/{coinTossScene.tsx,types.ts,coinTossScene.test.tsx}
│   └── components/coinFace/coinFace.tsx
├── components/liveGameUi/broadcastFieldCard/    # the scene during the ceremony
├── components/liveGameUi/broadcastMain/          # passes the toss to the field card
├── components/liveGameUi/broadcastOverlays/      # no ceremony windows
└── hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts
```
