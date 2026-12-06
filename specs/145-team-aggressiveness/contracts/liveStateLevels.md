# Contract: the levels in the live endpoint's situation and in a played snap

The levels travel with data the client already reads; there is no new endpoint.

## `LiveGameStateView.aggressiveness` (FR-023)

Added to the situation that `playSnap`, `kickoff`, `finishGame`, `readLiveState` and the watch read return (`packages/league/src/services/backgroundGameSimulation/types.ts`):

```ts
aggressiveness: {
  home: {
    level: 'conservative' | 'balanced' | 'aggressive';
    fixed: boolean;
  }
  away: {
    level: 'conservative' | 'balanced' | 'aggressive';
    fixed: boolean;
  }
}
```

- Each side's `level` is the level the next snap would use: the coach's choice when `fixed` is true, otherwise the automatic level from that team's roster, score and clock.
- Built by `formatLiveGameState(worker)`. A read of a saved game applies the saved rosters first (`rebuildLiveWorker`), so a reopened game shows the same levels as the screen it replaced, before its first snap.
- A watched game (spectator) carries the same view; no `fixed` is true there.

## `LivePlayView.aggressiveness`

```ts
aggressiveness: 'conservative' | 'balanced' | 'aggressive';
```

The level the **offense** played at on that snap, taken before the play changes the score and the clock. `playSnap` copies it to `play_called`. A play the client asked for (a punt or field goal) carries the level in force too.

## Client mapping

- `ServerGameState.aggressiveness?: GameLevelsView` (optional, so older states and mocks keep working; a missing view draws nothing and the auto-punt is today's rule).
- `executeBackendPlay` returns it on a played snap; `executePlayAsync` stores it with the new game state; `reopenedGameState` and `catchUpLiveGame` store it from the saved game.
- The scoreboard draws `aggressiveness[side]` beside each team; `useLevelNotice` compares successive values coming with played snaps.

## Invariants

- The client never works out a level (FR-024). The only client rule reads `aggressiveness[userSide].level` (`shouldAutoPunt`).
- A refused choice never changes the stored view.
- Two windows see a choice the next time they read the game, as they see the score.
