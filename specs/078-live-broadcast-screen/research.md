# Research: The Live Game as a Broadcast

Facts are from main at b2bb6d36 (RED-77 merged) on 2026-10-16. The design is the `Live Game` page of
the Claude Design export `~/Downloads/Endzone Simulator Career Mode (1).zip` (18:44), shot at 1280 and
390 px; its numbers below are read from the page's source.

## D1. What the screen is made of today (found)

- `liveGameBroadcast.tsx` composes `BroadcastHeader` (sticky, "REDZONE BOSS LIVE", a LIVE badge, the
  field, mute and fullscreen buttons), `BroadcastMain` and `BroadcastOverlays` (the pause window, the
  4th down toasts, the final summary, the coin toss and kickoff windows) on a fixed black gradient.
- `BroadcastMain` stacks `ScoreDisplay` (quarter, clock, running dot, logos, cities, names, records,
  scores, timeouts, possession, a line score by quarter; no down and distance), `GameFieldSection`
  (stadium banner, the field or "Game Starting Soon"), `PlayErrorBanner`, `GameControls`,
  `WeekScoreboard` and `BroadcastHelpFooter`.
- `GameControls` lives in `tacticalPrompts.tsx` (317–465): Start Game, Resume/Pause (pause opens the
  pause window), the speeds "Fast" and "Detailed", "Sim to End" behind `window.confirm`, and banners
  "FINAL Game Over" and "Initializing game...". There is no Next Play button; N steps a play.
- The game's shell already draws `GameHeader` (sticky, the REDZONE BOSS wordmark, Sign Out, the theme
  switcher), so two sticky headers stack on this page today.
- Mute changes local state only: the game plays no sound.
- The final summary opens in the same render that brings the last play's replays, covering them.
- The play log's snap rows carry quarter, `time` ("Q1 14:37 TB"), down, distance, yard line,
  `fieldPosition`, play type, result, yards, points, the offense's id and the highlight. Follow-up rows
  carry only play type, result, points, the team's id and the highlight; the opening kickoff's row has
  its kick and return yards and no team id. The current play-by-play prints "Q1 Q1 14:37 TB".
- The drive fields on `gameState.possession` are reset on every play and read nowhere.
- Team totals (`totalYards`, `passingYards`, `rushingYards`, `turnovers`) are kept per play in the
  browser and replaced by the box score after "Sim to End" or for a game opened finished.
- Theme: next-themes on `html.dark`; the game's light tokens are scoped to `.game-shell`; team-colored
  text must go through `readableTeamColor` / `useTeamTextColor` (a test fails any raw team color as
  text); `inkOn` picks ink on a team fill; `fieldColor` picks a team color for the grass. Oswald is
  `font-display`, Barlow is the shell's body font.

## D2. The layout (owner's answers, the design)

- **Decision**: one column, max 1280 px, 16 px gutters and 16 px gaps, as the design:
  1. a strip with "● LIVE · WEEK n" (the shell's header keeps the wordmark; the broadcast's own sticky
     header goes, with its field and mute buttons);
  2. the scoreboard bar;
  3. the field card: the field and its replay, the caption row (offense chip, the play's description,
     the controls), the progress bar; the error banner under it as today;
  4. a grid of panels (`auto-fit`, min 340 px): PLAY-BY-PLAY on one side; the drive panel and TEAM
     STATS on the other;
  5. the week's other games, then a one-line key legend.
- Away team on the left, home on the right, everywhere on the page (the scoreboard, the team stats),
  as a broadcast reads "ARI @ GB".
- The 4th down toasts, the coin toss and kickoff windows, the pause window (ESC) and the final summary
  keep opening over the page.
- **Dropped**: `BroadcastHeader`, `ScoreDisplay`, `GameControls`, the stadium banner, the field
  toggle (the field always shows, as RED-70 made it), mute and its M key. The line score by quarter
  is not in the design; it stays in the final summary.

## D3. Colors and themes

- **Decision**: the broadcast gets its own tokens on its root, the design's palette in the dark theme
  and a warm light palette in the light one, so the shell's neutral greys don't dull the design:

  | Token    | Dark (design) | Light     |
  | -------- | ------------- | --------- |
  | page     | `#0a0303`     | `#f6f1ef` |
  | surface  | `#120707`     | `#ffffff` |
  | raised   | `#1a0a0a`     | `#fbf7f6` |
  | line     | `#2e1717`     | `#e5dad7` |
  | ink      | `#f3eaea`     | `#1d1414` |
  | muted    | `#a89494`     | `#6b5c5a` |
  | amber    | `#fbbf24`     | `#b45309` |
  | live red | `#dc2626`     | `#dc2626` |

- Team fills (the abbreviation box, the offense chip, the drive panel's top border, the play-by-play
  bars) take the team's color with `inkOn` for their text; team-colored text takes
  `useTeamTextColor`. The scoreboard's team side keeps the design's gradient from the team color to
  the surface in the dark theme; in the light one the gradient starts at the team color at 18% so the
  nickname reads in the ink.
- Every text keeps 4.5:1 on its background in both themes (SC-003), checked by a test like
  `teamColorsReadable.test.tsx`.
- The play-by-play bars and the drive panel's top border (owner, 2026-10-16, after the running game):
  the team's own main color, lightened on the dark panel or darkened on the light one only until it
  reaches 3:1 (WCAG's least for what isn't text). Taking the second color when the main one faded,
  as the design draws CHI's orange, made GB's and MIN's bars gold, like each other and like the
  highlight's amber.

## D4. The scoreboard bar (design numbers)

- Grid `1fr auto 1fr`, 8 px radius, 1 px line. Each side: a 48 px box with the abbreviation (Oswald
  700 16) in the team's color with a 2 px border in its second color; the nickname (Oswald 600 20,
  ellipsis); three timeout marks (14×4, amber when left, the line color when used); the ball (12×8,
  brown with a white edge) beside the team with the ball, and a 3 px amber underline on its side; the
  score (Oswald 600 44, tabular).
- The middle (min 118 px): the quarter (Q1–Q4, OT; Oswald 13, muted), the clock (Oswald 600 28), the
  down and distance in a chip (Oswald 13; amber with dark ink at the end, reading FINAL).
- **Phone** (under 560 px): the design runs off the screen. The nickname hides, the box is 40 px, the
  score 32 px, the middle 96 px, so the bar fits 390 px with its padding.

## D5. The caption row, the controls and the progress bar

- The row (12 px gaps, wraps): the offense's chip (Oswald 12, the team's color, `inkOn`), the play's
  description (Barlow 500 15, wraps), the controls on the right; on a phone the controls take their
  own line.
- **Which play**: the caption follows the replay on the field. Each field replay carries its
  description and offense (`FieldHighlight.caption`), built where the replays are built; a quarter's
  end keeps the last caption. To share the replay's state, the highlight sequence moves up from
  `FieldVisualization` to the broadcast's field card, which hands it to the field, the caption and the
  play-by-play.
- **Controls** (owner, 2026-10-16): PLAY/PAUSE (36 px, the live red, Oswald 14, min 76 px) starts the
  game, pauses it and resumes it; pausing no longer opens the pause window, which stays on ESC, since
  the page now shows what the window showed. FAST SIM is today's "Sim to End", with its confirmation.
  The speed button cycles the game's speeds (FAST, DETAILED) and reads the current one. No ◀ ▶.
- **Progress**: 3 px, amber on the line color: the regulation time played, `((quarter − 1) × 900 +
900 − clock) / 3600`, full in overtime and at the end.

## D6. The play-by-play list

- Built from the play log, newest first, max 420 px with its own scroll, header "PLAY-BY-PLAY" and the
  current quarter. Each row: a 4 px bar (amber on a highlight, else the offense's color), the clock
  (Oswald 14), the down and distance with the spot ("1ST & 10 · ATL 27"; "KICKOFF", "EXTRA POINT",
  "2-PT TRY" for the follow-ups), a tag and the description (14, wraps).
- **Tags** from the row's play: a gain "+9", a loss "−7", "INC", "TD", "FG", "NO GOOD", "XP", "INT",
  "FUM", "PUNT", "TB", "RET 30". Amber on a highlight, red on a loss.
- **The spot** "ATL 27" is the side of the field and its yard line; `wordLines.ts` already computes it
  privately (`spotParts`), so it moves to its own module for both.
- **Lit row**: the row whose description matches the replay on the field, among the last play's rows.
- The clock is read from `time` without its quarter and team ("Q1 14:37 TB" → "14:37").

## D7. The drive panel

- **Decision**: the website works the drive out from the play log, since nothing keeps it: walking back
  from the newest row, the snaps run by the team that has the ball, until a row of the other team or a
  kickoff. Plays: those snaps but punts and kicks; yards: their gains; time: the game clock at the
  drive's first snap less the clock now. A new possession starts at 0 plays, 0 yards, 0:00.
- Title "{ABBR} DRIVE", a 3 px top border in the team's color; PLAYS, YARDS, TIME (Oswald 600 28).
- SC-004 is checked over a whole game against the play-by-play.

## D8. The team stats panel

- Header "TEAM STATS"; a row of abbreviations, then TOTAL YARDS, PASSING, RUSHING, TURNOVERS
  (labels Barlow 600 12 muted, centered; numbers Barlow 600 15, tabular), away left, home right, from
  `homeTeamStats` and `awayTeamStats`.

## D9. FINAL

- **Decision**: when the game is over, the field shows the design's FINAL word with the line
  "ARI 28 – 30 GB" (the leader's way RED-74's lines write scores) once the last play's replays rest;
  the scoreboard's chip reads FINAL. The final summary opens 1.6 s after the word comes in (the
  design's fast end), instead of with the last play. A game opened finished shows FINAL at once and
  the summary as today. After "Sim to End", FINAL shows when the result comes back.
- Reduced motion: the word without moving (RED-74).

## D10. Phone and both themes

- 390 px: the scoreboard as D4, the caption's controls on their own line, the panels in one column,
  no horizontal scroll (SC-002). Both themes from D3.
- Frames: the RED-77 harness (`replay-frame-harness` memory) shoots the page in jsdom at 1280 and
  390 px in both themes, next to the design's 1280 and 390 px shots.

## D11. What the owner left out (2026-10-16)

- The design's ◀ and ▶ and the replay from the list: not built. The N key ("next play" while paused)
  stays as it is today; it was not part of the design's controls.
- Kick Cam (RED-80); player names in the big words (waiting for the engine); the perspective field,
  the caption's tags and the leaders' panels (RED-76, on this caption row).
