# Implementation Plan: The Live Game Only Stops When the Player Stops It

**Branch**: `lpansarini/red-86-jogo-ao-vivo-pausa-sozinho-e-selo-de-turnover-on-downs-com-o` |
**Date**: 2026-10-22 | **Spec**: [spec.md](spec.md)

## Summary

Three small changes in `packages/website`, each found from the production game of 2026-10-22 (see
the spec's "What the investigation found"):

1. **The flag read before every game request gets a limit.** `lib/gameAvailability.ts` reads the
   `game` flag through Supabase's REST API from the proxy, with no timeout; one read held a live
   snap 57 s. The read now aborts after 2 s, and a failed read keeps the last answer read instead
   of closing the game (a game never read open stays closed). A failed read logs one
   `[game-flag]` line with its time and error, so the next production session shows whether reads
   are slow.
2. **The reason for a stop shows above the field.** `broadcastMain.tsx` rendered the play error
   banner (with Try again) under the field card, out of sight on a laptop. It moves between the
   scoreboard and the field card.
3. **A turnover on downs names the offense.** `fieldHighlights.ts` credited every turnover without
   points to the team that took the ball; a turnover on downs now names the offense that failed.

Nothing changes in the engine or the league: the half ended with the clock (spec, User Story 3),
and the client engine goes through the player's 4th down and the half without stopping or asking
for a snap twice, which `useGameEngineHalftime.test.ts` now keeps covered.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 16.1 (proxy on the Node runtime), React 19
**Primary Dependencies**: `@supabase/supabase-js` (PostgREST builder's `abortSignal`)
**Testing**: Vitest projects `site` and `game` (`yarn workspace @endzone/website run test`)
**Target Platform**: Vercel (functions and proxy in cle1), Supabase us-east-2
**Constraints**: the proxy runs before every `/play` request, Server Actions included

## Constitution Check

- Every fix ships with a test that fails without it (CLAUDE.md, Bug Fix Testing Policy): checked
  by reverting each fix (tasks T002, T004, T006).
- Files stay within the size limits; no new files besides the guard test.

## Project Structure

```text
packages/website/
├── lib/gameAvailability.ts (+ .test.ts)                     # flag read: 2 s limit, last answer kept
├── game/components/liveGameUi/broadcastMain/broadcastMain.tsx # error banner above the field
├── game/components/liveGameUi/liveGameBroadcast.test.tsx      # banner order test
├── game/lib/gamePlay/fieldHighlights.ts (+ .test.ts)          # turnover on downs names the offense
└── game/lib/gamePlay/useGameEngineHalftime.test.ts            # engine through 4th down and the half
```

## Production check

After the deploy, a session at fast through halftime, read from `vercel logs`: `[game-action]`
lines as in RED-85, and any `[game-flag]` line (none expected; one means the REST read was slow or
failed and the game kept its last answer).
