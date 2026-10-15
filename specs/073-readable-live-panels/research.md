# Research: The Pause Statistics, the Week Ticker and the Linescore Read in Both Themes

Facts are from main at 46c2243 on 2026-10-15. The owner took the proposed answers on 2026-10-15
("Faça o recomendado").

## D1. The pause statistics follow the theme

- `game/components/liveGameUi/playerStatsPanel.tsx` is drawn only by the pause window
  (`pauseModal.tsx:186`), whose card is `bg-background`: white in the light theme, near black in the
  dark one.
- **Decision**: the five fixed `text-white` (the Team rows' two values, the category titles, the
  category tables' two team cells) become `text-foreground`, like RED-50. The labels already use
  `text-muted-foreground`; the team-colored headers keep RED-67's `teamText`.

## D2. The week ticker stays dark in both themes, with light text

- `weekScoreboard/weekScoreboard.tsx`: each game's row is a team bar, a middle cell and a team bar,
  inside a card that follows the theme. The bars are fixed slate gradients; their names and scores
  took the theme's text color. The middle cell was `bg-black/40` over the card (mid gray in the light
  theme) with `text-muted-foreground` for the quarter and the clock icon.
- Measured (WCAG relative luminance, Tailwind's palette):

  | Text                      | Background                               | Before                       | After                                         |
  | ------------------------- | ---------------------------------------- | ---------------------------- | --------------------------------------------- |
  | names and scores          | slate-700 / slate-600 bars, light theme  | 1.91 / 2.61                  | white: 10.35 / 7.58                           |
  | a winner's score          | green-200 on green-600, both themes      | 2.72                         | green-100 on green-700: 4.57                  |
  | a winner's name           | white on green-700 → green-600           | 5.02 / 3.30                  | white on green-800 → green-700: 7.13 / 5.02   |
  | the coach's own game      | theme text on `primary/30` over the card | pink in the light theme      | white on red-900 → red-800: 10.02 / 8.31      |
  | a score that just changed | yellow-400 on slate                      | 4.95 / 6.76                  | unchanged                                     |
  | LIVE, FINAL, quarter      | on slate-900                             | gray cell in the light theme | red-500 4.74, green-500 7.83, slate-300 12.02 |

- **Decision**: the owner's answer 1. The bars get `text-white`; a winner's bars move one shade
  darker (`from-green-800 to-green-700`) and its score to `text-green-100`; the coach's own game gets
  solid `from-red-900 to-red-800` instead of a translucent primary over the card; the middle cell is
  `bg-slate-900` with `text-slate-300` for the quarter and the clock. The ticker looks the same in both
  themes, as the rest of the live broadcast does.
- **Alternative considered**: bars in the theme's surfaces. It changes the ticker's look; not chosen.

## D3. Both linescore totals in white

- `scoreDisplay.tsx` draws the line by quarter on the scoreboard's panel, black in both themes
  (RED-67). The quarter values are white, the visitor's total `text-primary`, the home team's
  `text-accent`, a background token (`--accent`: 0 0% 96.1% light, 0 0% 14.9% dark, #262626).
- **First decision**: the owner's answer 2, the home total in `text-primary` like the visitor's.
- **Measured in the running game**: the red (rgb 220, 40, 40) reads 3.7 to 4.1:1 on the panel's near
  black (black/40 over black/60 over a black to zinc-900 page), under 4.5:1 for the totals' small
  bold text; the visitor's total always had it.
- **Decision**: the owner's "faça o recomendado" after that check: both totals `text-white`, like the
  quarter values (about 17:1).

## D4. Tests

Like RED-50, the tests check the text's color classes, since jsdom has no stylesheet; the contrast
itself is measured in the running game (quickstart).

- `playerStatsPanel.test.tsx`: no `.text-white` on the Team tab, and its row values in
  `text-foreground`; on the Passing tab, no `.text-white`, the "Passing Leaders" title and a value in
  `text-foreground`.
- `weekScoreboard.test.tsx`: the bars in `text-white`; a winner's bar `from-green-800 to-green-700`
  with its score `text-green-100`; the coach's own game `from-red-900 to-red-800`; LIVE's and FINAL's
  cell `bg-slate-900`, the quarter `text-slate-300`. Its sample games move to the file's top so both
  blocks use them.
- `scoreDisplay.test.tsx`: both totals in `text-white`, the home one not `text-accent`. It fails on
  today's code (the background token) and on the red version.
- On today's code all seven new tests fail with the issue's symptom (white values and titles, theme
  text on the bars, the background token on the home total).

## D5. Out of scope

- Team colors as text (RED-67), the 4th down card and the play-by-play (RED-50), the live page's
  layout, and the pause window's own tabs and buttons.
