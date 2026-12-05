# Feature Specification: Kicks Show Their Highlight on the Field, with the Team's Logo

**Linear**: RED-144 (https://linear.app/redzonegame/issue/RED-144/field-goal-convertido-nao-mostra-o-highlight-no-campo-e-o-highlight)

**Feature Branch**: `lpansarini/red-144-field-goal-convertido-nao-mostra-o`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "RED-144: Field goal convertido não mostra o highlight no campo, e o highlight usa a sigla do time em vez da logo. A made field goal in a live game (4th & goal at BAL 2, 19 yards) showed no highlight on the field. Every made field goal must show its highlight, as other scoring plays do, and highlights must show the team's logo instead of its abbreviation."

## Original Issue

**RED-144: Field goal convertido não mostra o highlight no campo, e o highlight usa a sigla do time em vez da logo**

Project: none · Labels: Bug · Milestone: none · Priority: Medium · no comments.

> Num jogo ao vivo, o play-by-play registrou um field goal convertido, mas nenhum highlight apareceu na tela:
>
> ```
> 0:31
> 4TH & GOAL · BAL 2
> FG
> Smack 19-yard field goal is GOOD
> ```
>
> **O que se espera**
>
> - Todo field goal convertido mostra o highlight no campo, como acontece nas outras jogadas que pontuam.
> - No highlight, o time aparece pela logo (por exemplo, a logo do Packers) e não pela sigla (`GB`). Isso vale para todos os highlights que hoje mostram a sigla.
>
> **Como reproduzir**
>
> Assistir a um jogo ao vivo até um field goal curto convertido no 4th & goal. A linha aparece no play-by-play, mas o campo não mostra o highlight.
>
> Agent notes
>
> - The highlight words and badges compose the team with `abbreviation`: `liveGameUi/highlightReplay/components/replayStage/replayStage.tsx:48-58` (`wordLineText(..., abbreviationOf)` and `${badgeTeam.abbreviation} ${badge.label}`) and `liveGameUi/fieldVisualization/components/sketchBigWord/sketchBigWord.tsx:37-52`. The logo replaces the abbreviation in both.
> - Kicks on the field came with RED-111 (PR #146). Check whether a `field_goal` play from 4th & goal near the goal line (BAL 2, 19 yards) gets a big word or replay at all, and why not; the bug-fix test must reproduce this play.
> - The play-by-play line above is from the owner's live game on 2026-12-03.

## Clarifications

### Session 2026-12-04 (decided unattended, owner to confirm)

The owner asked for the recommended option at every decision point.

- Q: The cause is not the goal line. Since RED-111, every snapped kick reaches the field with its players drawn (a sketch). Over a sketch the field draws only the big word, never the kick's badge, and a field goal that does not decide the game has no big word. So every such made field goal shows nothing, from any distance. What should come back: the badge the kick scenes had before RED-111 ("FG GOOD · 19 YDS"), or a big word like a touchdown's for every made field goal? → A: The badge. RED-111's spec required that "the words and badges today's kick scenes show (GOOD, NO GOOD, BLOCKED, TOUCHBACK, the return yards, whose ball and where) still show", so this restores what it promised, for every kick that lost it (made, missed and blocked field goals, punts, kickoffs). The big word stays for the field goal that decides the game, as designed (`bigWords.ts`). Alternative not taken: "IT'S GOOD" over every made field goal. It would fix field goals only and leave punts and kickoffs without their badges.
- Q: Should the badge also come back over runs and passes drawn with players (+25 YARDS, SACK ON 3RD DOWN)? → A: No. Those have shown only the big word over the players since RED-21 (commit `3b6e94c3`), by design. Only kicks lost something they had.
- Q: Where does the logo replace the abbreviation? → A: In every badge and big-word line on the field, both over the ball-only replay and over the players. Elsewhere the text stays as it is: the play-by-play rows, the play caption, and the screen reader's text. A team without a logo, or whose logo fails to load, shows its abbreviation in the badge, as text, as today.

## Design source

No new artboard. The change restores the kick badges RED-111 kept from the ball-only replay (`specs/111-field-players-kicks`), and draws the team the way RED-102 draws it everywhere else (`TeamMark`, `specs/102-team-logo-everywhere`). In the badge and the big word's line, the logo takes the abbreviation's place at the text's height.

## Findings in the code

Read on 2026-12-04. Paths are under `packages/website/game/`.

- **Why the field goal shows nothing.**
  - `components/liveGameUi/fieldVisualization/fieldVisualization.tsx`: over a sketch it draws `FieldPlayers` and `SketchBigWord`, and `HighlightReplay` (which draws the badge) only when there is no sketch (`replayShown && !sketch`).
  - `SketchBigWord` draws the scene's word only, never its badge.
  - `lib/gamePlay/bigWords.ts`: a made field goal gets "IT'S GOOD" only when it decides the game (`decisive`).
- **The server is not the cause.** The highlight for the owner's play is `{ kind: 'field_goal', label: '19-YARD FIELD GOAL' }`. Its path runs from the offense's 91 to 110, and its sketch has 22 players. A field goal from the opponent's 30 renders the same way.
- **A component-test probe** (LivePlay through `fieldHighlightsOf` to `FieldVisualization`, players mocked) recorded the text on the field over 4 s:

  | Play                                  | Text on the field             |
  | ------------------------------------- | ----------------------------- |
  | FG at the opponent's 2, with players  | none                          |
  | FG at the opponent's 30, with players | none                          |
  | FG at the opponent's 2, ball only     | "FG GOOD · 19 YDS"            |
  | Punt with players                     | none                          |
  | Punt, ball only                       | "BAL RET 8"                   |
  | TD run with players                   | "TOUCHDOWN", "NYJ · 2-YD RUN" |

- **The tests lock the gap in.** `fieldVisualizationKicks.test.tsx` asserts that `highlight-replay` is absent over a kick with players, and the field goal word test only covers `decisive`.
- **Where the abbreviation goes in.**
  - `lib/gamePlay/wordLineText.ts` turns a line's parts (`WordPart`: text, or `{ team }`) into text with each team's abbreviation.
  - `replayStage.tsx` builds the badge's text from `badge.parts`, or from `${abbreviation} ${label}` when `withAbbreviation` is set.
  - `BigWord` and `ReplayBadge` render a plain string.
  - The live game's `TeamInfo` carries `logoUrl`; the scoreboard and the play-by-play already show it.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every kick shows its badge on the field (Priority: P1)

A coach watches a live game. When a field goal is good, the field shows its badge ("FG GOOD · 19 YDS") as the ball goes through, whether or not the kick decides the game and from any distance, including a short kick on 4th & goal. A missed or blocked field goal shows its badge, and so do a punt and a kickoff (the return yards, the touchback). A field goal that decides the game still shows its big word.

**Why this priority**: it is the bug. Since RED-111 the field shows nothing on most kicks, so a scoring play passes unnoticed.

**Independent Test**: render the field with a made field goal drawn with its players, not deciding the game, snapped from the opponent's 2, and check that the badge "FG GOOD · 19 YDS" appears once the ball lands.

**Acceptance Scenarios**:

1. **Given** a made 19-yard field goal from 4th & goal at the opponent's 2, drawn with its players, that does not decide the game, **When** it plays on the field, **Then** the badge "FG GOOD · 19 YDS" appears after the kick.
2. **Given** the same kick from the opponent's 30 (47 yards), **When** it plays, **Then** the badge "FG GOOD · 47 YDS" appears.
3. **Given** a missed or blocked field goal that does not decide the game, drawn with its players, **When** it plays, **Then** its badge (NO GOOD, BLOCKED) appears.
4. **Given** a punt or a kickoff drawn with its players, **When** it plays, **Then** its badge (the return yards, or TOUCHBACK) appears.
5. **Given** a field goal that decides the game, **When** it plays, **Then** its big word shows as today, and the badge shows only once the word has gone.
6. **Given** a run or a pass drawn with its players, **When** it plays, **Then** only its big word shows, if it has one, as today: no badge.

---

### User Story 2 - Highlights show the team's logo (Priority: P2)

On the field, every badge and every big word's line that names a team shows the team's logo in place of its abbreviation: "[Packers logo] +25 YARDS", "TOUCHDOWN / [Jets logo] · 2-YD RUN". A team with no logo, or whose logo fails to load, still shows its abbreviation.

**Why this priority**: the second request of the issue. It continues RED-102 on the field's highlights, which RED-102 left as text.

**Independent Test**: render a highlight whose badge or line names a team that has a logo, and check that the logo image (alt: the team's full name) stands where the abbreviation was. Then render the same highlight for a team with no logo, and check that the abbreviation shows.

**Acceptance Scenarios**:

1. **Given** a big play whose badge reads "ATL +25 YARDS" today, **When** the home team has a logo, **Then** the badge shows the logo followed by "+25 YARDS".
2. **Given** a touchdown whose line reads "NYJ · 2-YD RUN" today, **When** the team has a logo, **Then** the line shows the logo followed by "· 2-YD RUN", over the ball-only replay and over the players.
3. **Given** a team with no logo, **When** its badge or line shows, **Then** it shows the abbreviation, as today.
4. **Given** any highlight, **When** a screen reader reads it, **Then** it reads the same text as today.

### Edge Cases

- **Dark theme**: the logo uses the dark variant, as `TeamMark` does.
- **A logo that fails to load**: the badge shows the team's abbreviation instead.
- **Width near the field's edges**: the badge stays inside the field, with the logo counted in its width.
- **Phone width**: the logo scales with the badge's text size.
- **The play-by-play and the caption** keep their abbreviations. They are text rows, out of this issue.
- **The ball-only replay** (no sketch) already shows the badges; it gains only the logo.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Over a kick drawn with its players (a sketch whose formation is a field goal, punt or kickoff), the field MUST show the kick scene's badge, at the same moment and in the same place as over the ball-only replay: once the ball stops, and not while a big word is showing.
- **FR-002**: Every made field goal MUST show its badge, whatever the distance, the down, or whether it decides the game. A field goal that decides the game MUST keep its big word.
- **FR-003**: Over a run or a pass drawn with its players, the field MUST show no badge, as today.
- **FR-004**: In every badge and big-word line on the field, a team part MUST show the team's logo (dark variant in the dark theme), sized to the text. A team with no logo, or whose logo fails to load, MUST show its abbreviation.
- **FR-005**: The screen reader's text for a highlight MUST stay the same as today, with the abbreviation.
- **FR-006**: The play-by-play rows and the play caption MUST NOT change.
- **FR-007**: The fix MUST ship with tests that fail without it (constitution II):
  - the owner's play (made 19-yard field goal from 4th & goal at the opponent's 2, drawn with players, not decisive) shows "FG GOOD · 19 YDS";
  - a punt drawn with players shows its badge;
  - a run drawn with players shows no badge;
  - a badge and a big-word line show the logo for a team with one, and the abbreviation for a team without.

  The existing assertions that no badge shows over a kick with players are changed to expect the badge.

### Key Entities

- **Highlight**: a play the field replays, with its scene's badge and, for big moments, a big word with a line.
- **Badge**: the small label that comes in where the ball stops ("FG GOOD · 19 YDS", "ATL +25 YARDS").
- **Big word and line**: the band across the field ("TOUCHDOWN") and the line under it ("NYJ · 2-YD RUN").
- **Team mark**: the team's logo, or its abbreviation when it has none.

## Measurement _(mandatory)_

- **Events**: none new. The field already counts replays (`live_play_replayed`). This fix restores what the field shows, and nothing here is a new choice to count.
- **Features**: none.
- **Dashboards**: none.
- **After the merge**: `/finish-issue` does not need `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the component tests, 100% of made field goals drawn with players show their badge, at 19 and 47 yards, decisive or not.
- **SC-002**: Every kick formation drawn with players (field goal, punt, kickoff) shows its badge. Runs and passes drawn with players show none.
- **SC-003**: Every team part of a badge or line shows the logo for a team that has one, and the abbreviation for a team that does not, in the light and dark themes.
- **SC-004**: The owner's play, replayed in a local live game, shows "FG GOOD · 19 YDS" with the field drawn, checked in the browser.

## Assumptions

- **Home highlight**: none.
- **Player notes**: none in the header. Players see the fix (kick badges back, logos in highlights), so the title of this spec is the item shown in the game's "What's new".
- **No new events or dashboards** (Measurement).
- **No artboard**: restoring a badge the design already has and placing an existing team mark in it is not a screen redesign (Design source).
- **The big word's rule is unchanged.** A field goal that does not decide the game shows a badge, not a big word.
