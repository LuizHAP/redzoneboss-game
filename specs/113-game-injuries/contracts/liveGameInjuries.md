# Contract: Injuries in the Live Game (league and website)

How an injury reaches the coach's live game and the reopened game. No new route: the live actions'
responses grow a field.

## League (`packages/league/src/services/backgroundGameSimulation/`)

```ts
// types.ts
export interface LiveInjuryView {
  playerId: string;
  playerName: string;
  side: 'home' | 'away';
  teamId: string;
  position: string;
  injury: InjuryName;
  weeks: number | null;      // null = out for the season
  starter: boolean;
}

LivePlayView.injuries: LiveInjuryView[]          // drawn on this play, [] otherwise

LiveGameRead.injuries: Array<LiveInjuryView & { afterPlay: number }>   // afterPlay: index in `plays`
```

- `executeLivePlay` returns the injuries of its request on the play's view; `finishLiveGame` returns
  `injuries: LiveInjuryView[]` the finish drew (not the earlier ones, which analytics already counted).
  The opening kickoff's own response carries none; its injury shows when the game is reopened.
- `readLiveGame` fills `LiveGameRead.injuries` from `situation.injuries` (`playCount` of the draw is
  its `afterPlay`).
- `Situation.injuries` (zod optional) and `live_games.rosters` carry the state (`data-model.md`).

## Website

`LivePlay` (`game/lib/gamePlay/types.ts`) gains `injuries: LiveInjury[]` with the same fields.

```ts
// game/lib/gamePlay/backendPlayEvents.ts
injuryEventOf(injury: LiveInjury, play: LivePlay, context: PlayEventContext): SimulationEvent
```

- `eventType: 'injury'`, `description: "{playerName} is hurt ({injury}) and will not return."`,
  `details: { injury: true, side, position, weeks, playerId }`, `time` as the play's.
- It follows its play in the log and is not a play: no snap counted, no drive effect, no stats.
- `playRowOf` returns `tone: 'injury'`, `tag: 'INJURY'`, `situation: ''` for it; `PlayByPlayList`
  draws the board's red dot and "Injury" chip (`LiveInjury.dc.html`), `data-testid="injury-row"`.
- `savedPlayLog` inserts the events of `LiveGameRead.injuries` after their `afterPlay`.

## What the coach does not get

No pause, no dialog, no choice of replacement, no change to the play-calling controls (FR-009).

## Analytics

`playSnap.ts` and `finishGame.ts` send `player_injured` for each returned injury whose `teamId` is the
coach's (`contracts/injuryAnalytics.md`).
