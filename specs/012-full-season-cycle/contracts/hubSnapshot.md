# Contract: Hub Snapshot (`packages/shared/src/types/hub.ts`)

What the Central reads from `hubSnapshotService`. Additions only; existing fields keep their
meaning.

```ts
type HubWeekCardState = 'gameDay' | 'inProgress' | 'weekDone' | 'noGames' | 'seasonComplete';

type HubOffWeekReason = 'bye' | 'awaitingPlayoffs' | 'missedPlayoffs' | 'eliminated';

interface HubGame {
  // existing fields …
  playoffRound: PlayoffRound | null;
  homeSeed: number | null; // playoff games only: the matchup, Around the playoffs and the bracket show seeds
  awaySeed: number | null;
}

interface HubWeekCard {
  // existing fields …
  offWeek: HubOffWeekReason | null; // set when state is weekDone and the team has no game
  advance: HubAdvance | null; // null when the week cannot be advanced
}

interface HubAdvance {
  week: number; // the week the button closes
  label: string; // "Advance to week 9", "Start the playoffs",
  // "Advance to the Divisional round", …
}

interface HubPlayoffs {
  round: PlayoffRound; // the round being played
  seeds: Record<
    'AFC' | 'NFC',
    Array<{ seed: number; team: HubTeamSummary; finish: PlayoffFinish | null }>
  >;
  teamSeed: number | null; // null = the player's team missed the playoffs
  teamFinish: PlayoffFinish | null; // set once the team is out
}

interface HubSeasonResult {
  year: number;
  champion: HubTeamSummary;
  superBowl: HubGame; // the score under the champion
  teamFinish: PlayoffFinish | 'missed';
  teamSeed: number | null;
  teamRun: HubGame[]; // the team's playoff games, Wild Card first (empty when it missed)
  conferenceChampions: HubTeamSummary[]; // AFC, NFC
  divisionWinners: Array<{ team: HubTeamSummary; conference: 'AFC' | 'NFC'; division: string }>; // 8
  nextYear: number;
}

interface HubOffseasonPlayer extends HubTopPlayer {
  age: number;
}

interface HubOffseasonSummary {
  year: number; // the season the offseason closed (the card reads "The <year> offseason")
  retirements: Array<{
    player: HubOffseasonPlayer;
    seasons: number; // experience at retirement
    replacedBy: HubOffseasonPlayer;
    slot: string; // the depth chart spot the rookie took: "starting K", "LG2"
  }>;
  risers: Array<{ player: HubOffseasonPlayer; before: number; after: number }>; // top 3 of the team
  fallers: Array<{ player: HubOffseasonPlayer; before: number; after: number }>; // top 3 of the team
}

interface HubSnapshot {
  // existing fields …
  playoffs: HubPlayoffs | null; // only while the season is in the playoffs
  seasonResult: HubSeasonResult | null; // only when the season is completed
  offseason: HubOffseasonSummary | null; // a later season, until the team's first completed game
}
```

## Rules

| Season / week                                               | `weekCard.state`                      | `offWeek`          | `advance.label`                          |
| ----------------------------------------------------------- | ------------------------------------- | ------------------ | ---------------------------------------- |
| regular, team game this week (scheduled)                    | `gameDay`                             | null               | null                                     |
| regular, team game completed, week < totalWeeks             | `weekDone`                            | null               | `Advance to week N+1`                    |
| regular, no team game, week < totalWeeks                    | `weekDone`                            | `bye`              | `Advance to week N+1`                    |
| regular, week = totalWeeks with no team game (base week 17) | `weekDone`                            | `awaitingPlayoffs` | `Start the playoffs`                     |
| regular, week = totalWeeks, team game completed             | `weekDone`                            | null               | `Start the playoffs`                     |
| playoffs, team plays this round                             | `gameDay` / `inProgress` / `weekDone` | null               | `Advance to the <next round>`            |
| playoffs, team missed                                       | `weekDone`                            | `missedPlayoffs`   | `Advance to the <next round>`            |
| playoffs, team eliminated                                   | `weekDone`                            | `eliminated`       | `Advance to the <next round>`            |
| playoffs, Super Bowl week                                   | as above                              |                    | `Finish the season`                      |
| completed                                                   | `seasonComplete`                      | null               | null (the view offers `startNextSeason`) |

Round names: Wild Card round, Divisional round, Conference Championships, Super Bowl. The week card
header names the round of a playoff week instead of "Week N".

## Design

Approved reference: the Claude canvas "Redzone Season Cycle"
(https://claude.ai/artifact/8v64b34V5bXqwNXJeNotyU), made on 2026-10-25 in the visual language of
`Career HQ.dc.html`. Each artboard and what it covers:

| Artboard         | Covers                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Main`           | Central in a playoff week: round header, seeds on the matchup, "Win or go home" line, Around the playoffs, Playoff picture                       |
| `OffWeek`        | the four `offWeek` reasons: copy, badge and advance label of each                                                                                |
| `SeasonComplete` | `seasonComplete`: champion and Super Bowl score, the team's run, honors, "Start the <year> season" (tweak: the team won or not)                  |
| `NewSeason`      | the offseason summary under week 1's card: retirements with their rookies, top 3 risers and fallers                                              |
| `Bracket`        | the schedule's Playoffs tab: seven columns (AFC rounds, Super Bowl, NFC rounds), seeds, finals faded for the loser, scroll box on narrow screens |
| `Phone`          | the playoff week at 390 px: the week card first, the playoff picture, the team's record and seed                                                 |

The text on the artboards is the copy to ship (English, like the rest of the game).
