# Research: Team Colors Readable on Every Screen, in Both Themes

## D1. One function for a readable team text color

- **Decision**: `game/lib/teamColor/readableTeamColor.ts` provides `readableTeamColor(color,
surface, tint?)`. It returns the color itself when it already reaches 4.5:1 against the surface.
  Otherwise it keeps the hue and saturation and moves lightness one point at a time, up on a dark
  surface (luminance under 0.18) and down on a light one, until it reaches 4.5:1.
  - `surface` is `'light'`, `'dark'` or a hex. A theme name stands for that theme's hardest surface
    (`THEME_SURFACES`: `#f0f0f0` light, `#262626` dark), so a text reads on the background, a card
    or a muted panel alike.
  - `tint` is the opacity at which the team's own color is laid over that surface behind the text.
    The function measures against that mix. A light team color tinted on the dark theme makes the
    background brighter, and a dark one tinted on the light theme makes it darker.
- **Rationale**: the owner chose to keep the team's color (D-owner, spec). The 32 teams run from
  black to white, so no fixed shade works on both themes. 64 colors in both themes are tested.
- **Alternatives considered**:
  - CSS `color-mix` or relative colors: they can't guarantee a contrast ratio.
  - Neutral text: the owner didn't choose it.

## D2. The hook components call

- **Decision**: `useTeamTextColor()` returns `teamText(color, surface?, tint?)`, bound to the
  current theme (next-themes' `resolvedTheme`).
  - The default surface is the theme.
  - A fixed panel passes its hex, or `{ light, dark }` when the panel looks different per theme.
  - Until the theme is known, the text reads as on the dark theme.

## D3. Every place, by the surface behind the text

The 60 text uses below were classified on 2026-10-14. Paths are under `game/components/` unless
they start with `screens/`.

**On the team's own color.** Secondary over primary, the same in both themes. Surface: the team's
primary.

| Files and lines                                                                       |
| ------------------------------------------------------------------------------------- |
| `franchise/teamCard.tsx:65`                                                           |
| `franchise/teamDetailsModal.tsx:100, 245`                                             |
| `liveGameUi/kickoffModal/components/fieldVisualization/fieldVisualization.tsx:67, 80` |
| `liveGameUi/coinTossModal/components/teamDisplay/teamDisplay.tsx:27`                  |
| `roster/playerCard.tsx:113, 176`                                                      |
| `roster/playerDetailsModal.tsx:390`                                                   |
| `screens/rosterScreen/rosterScreen.tsx:287`                                           |
| `screens/scheduleScreen/scheduleScreen.tsx:56`                                        |
| `standings/divisionStandings.tsx:141`                                                 |
| `standings/gameRecords.tsx:226, 291`                                                  |
| `standings/leagueRankings.tsx:272`                                                    |
| `standings/teamStatistics.tsx:189, 412`                                               |
| `standings/teamComparison.tsx:135, 167`                                               |
| `team/teamMark/teamMark.tsx:40`                                                       |

**On a theme surface.** Primary over the theme. The tint is the team color behind the text.

| Files and lines                                        | Tint  |
| ------------------------------------------------------ | ----- |
| `franchise/teamDetailsModal.tsx:118`                   | 12.5% |
| `liveGameUi/coinTossModal/coinTossModal.tsx:134, 143`  | none  |
| `liveGameUi/gameFinalModal/gameFinalModal.tsx:144`     | none  |
| `liveGameUi/kickoffModal/kickoffModal.tsx:54, 56, 116` | none  |
| `liveGameUi/tacticalPrompts.tsx:133, 215`              | 19%   |
| `liveGameUi/playerStatsPanel.tsx:272`                  | none  |
| `liveGameUi/playerStatsPanel.tsx:281`                  | 19%   |
| `roster/playerCard.tsx:195`                            | 19%   |
| `roster/playerDetailsModal.tsx:402`                    | 25%   |
| `roster/rosterFilters.tsx:142`                         | none  |
| `schedule/gameCard.tsx:169`                            | 12.5% |
| `schedule/gameCard.tsx:197`                            | none  |
| `schedule/playoffBracket.tsx:337`                      | 8%    |
| `schedule/playoffBracket.tsx:451, 482`                 | 12.5% |
| `schedule/weekSelector.tsx:66`                         | 8%    |
| `standings/teamStatistics.tsx:234, 317, 341, 347, 353` | none  |
| `standings/teamComparison.tsx:149, 153, 373, 382`      | none  |
| `screens/rosterScreen/rosterScreen.tsx:305`            | 19%   |
| `screens/scheduleScreen/scheduleScreen.tsx:72`         | 19%   |

**On a fixed panel**

| Place                                                                         | Surface                                                    |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `screens/franchiseScreen/franchiseScreen.tsx:383` (`bg-black/20` page header) | about `#cccccc` light, `#0a0a0a` dark                      |
| `franchise/teamCard.tsx:96` (inline gradient)                                 | `#1a1a2e` in both themes                                   |
| `liveGameUi/scoreDisplay.tsx:198, 232` (`bg-black/60`)                        | `#0a0a0a` in both themes; 19% tint on line 198 (see below) |
| `liveGameUi/playerStatsPanel.tsx:376, 380` (`bg-black/40`)                    | about `#999999` light, `#0a0a0a` dark                      |
| `liveGameUi/fieldVisualization.tsx:199` (arrow on the field)                  | green-700 `#15803d`                                        |
| `schedule/playoffBracket.tsx:451, 482` in the Super Bowl card                 | `from-yellow-50 to-amber-50`, `#fffbeb` in both themes     |

The scoreboard was first read as `bg-black/60` over each theme's page (`#666666` in the light
theme). The check in the running game (T016) showed the live broadcast page is
`from-black via-zinc-900 to-black` in both themes, so the light theme lifted Green Bay's score to a
near white (`rgb(217, 233, 228)`). The surface is now `#0a0a0a` in both themes, and the score keeps
the dark theme's shade (`rgb(77, 132, 118)`). The pause modal's stats header stays per theme: the
modal is a theme card, white in the light theme.

**Not text, left as they are**: icons drawn in the team color, backgrounds, bars, borders, rings and
shadows. That includes `weekSelector.tsx:65`, `scheduleView.tsx:238, 287`, `playoffBracket.tsx:198`
and `:326` (a conference color), `playerDetailsModal.tsx:469, 500, 535, 561`, the icons in
`teamStatistics.tsx` and `teamComparison.tsx`, `teamTint` and the strength bars.

**Already adjusted**: the play-by-play's offense badge (`playByPlayCommentary.tsx:306, 330`) picks
black or white with its own `getTextColor`. It stays as it is.

**Found, out of scope**: fixed white text on a team color with no contrast check, in
`screens/profileScreen/profileScreen.tsx:649`, `liveGameUi/fieldVisualization.tsx:94, 103` and
`liveGameUi/highlightReplay/highlightReplay.tsx:61-63`. These are white, not team colors as text;
they go in the PR as a note.

## D4. A guard against new raw team text colors

- **Decision**: `noRawTeamTextColor.test.ts` scans every game source file. It fails on a `color:`
  set straight from `primaryColor`, `secondaryColor` or `teamColor` that doesn't go through
  `teamText` or `readableTeamColor`.
- **Rationale**: the issue's rule is "never" (FR-004). The guard flags 56 places on the untouched
  code. The places it misses (colors passed through a variable, or a `fill` prop) are fixed by hand
  from D3, and the component tests cover them.

## D5. RED-50: theme text colors on the 4th down card and the play-by-play

- **Decision**: in `tacticalPrompts.tsx`'s 4th down card and `playByPlayCommentary.tsx`'s rows,
  fixed `text-white` and `text-white/70` become `text-foreground` and `text-muted-foreground`, as
  RED-50 proposed.
- **Rationale**: in the dark theme these tokens are white and light gray, so it looks the same; in
  the light theme they are dark.

## D6. Tests that fail without the fix

- `readableTeamColor.test.ts` and `useTeamTextColor.test.ts` cover the 64 colors in both themes, the
  hue kept, a color that already reads left alone, and a fixed panel.
- The guard test fails on the untouched code with 56 places.
- Component tests, with next-themes mocked to the dark theme and the Packers:
  - the roster title, the schedule title, the scoreboard's score and abbreviation, the kickoff's
    abbreviation, and the game card's abbreviation each measure at least 4.5:1 (SC-003);
  - in the light theme, the 4th down card's values and the play-by-play's description use theme
    text classes and no `text-white` (SC-004).
