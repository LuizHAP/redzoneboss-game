# Feature Specification: Standings Players Tab, Full Scrollable Leaders with Your Player Pinned, Photo and Logo, and a Check of Low Live-Game Numbers

**Linear**: RED-148 (https://linear.app/redzonegame/issue/RED-148/aba-jogadores-da-classificacao-numeros-baixos-do-meu-time-lista)

**Feature Branch**: `lpansarini/red-148-aba-jogadores-da-classificacao-numeros`

**Created**: 2026-12-07

**Status**: Draft (defaults pending owner)

**Input**: User description: "RED-148: Aba Jogadores da classificação: números baixos do meu time, lista completa com rolagem, foto e logo. On /play/standings?tab=players the 'Your player' block shows the coach's player with numbers far below the rest of the league. The rank looks right; the doubt is whether the values are really low or a counting error. Investigate: the coach's games are the only ones played live, the rest are simulated, so compare plays per game, passing yards per game and clock used per play, and check that every live play reaches the stats; and check how 'Your player' is picked (first player of the position, no ordering). Then change the screen: show every player of the category in a container that scrolls, pin the coach's player row at the bottom of the container while it is out of view, let it flow in place once the scroll reaches it, and show each player's photo (spec 099) and team logo in each row. The artboards come first on the canvas."

## Original Issue

**RED-148: Aba Jogadores da classificação: números baixos do meu time, lista completa com rolagem, foto e logo**

Project: none · Labels: none · Milestone: none · no comments.

> Em /play/standings?tab=players o bloco "Your player" mostra o jogador do meu time com números bem abaixo do resto da liga. A posição na lista parece certa. A dúvida é se os números estão baixos de verdade ou se é um erro de cálculo.
>
> ## O que foi visto (06/12/2026, liga real, semana 5)
>
> - Jardas de passe: Jordan Love (GB) em 31º, com 921 jardas em 5 jogos (184 por jogo). O 10º tem 243 por jogo e o líder 305.
> - Jardas corridas: MarShawn Lloyd (GB) em 19º, com 101 por jogo. O 10º tem 121.
> - O Green Bay tem 3-2 e 106 pontos feitos, um pouco abaixo da média.
>
> ## O que investigar
>
> 1. **Os números do meu time estão certos?** Os jogos do meu time são os únicos jogados ao vivo. Os outros são simulados pela liga. Comparar, nos meus jogos e nos simulados, o número de jogadas por jogo, as jardas de passe por jogo e o quanto o relógio corre por jogada. Ver também se toda jogada ao vivo entra nas estatísticas. Se o caminho ao vivo dá menos jogadas ou guarda menos estatística, o problema é esse, e não o engine.
> 2. **O jogador escolhido para "Your player".** O código pega o primeiro jogador da posição que o banco devolve, sem ordenar. Pode ser o reserva em vez do titular. As categorias de touchdowns também reaproveitam o jogador e a posição calculados por jardas.
>
> ## O que mudar na tela
>
> - Mostrar todos os jogadores da categoria, não só os 10 primeiros, dentro de um container com rolagem.
> - A linha do meu jogador fica presa no rodapé do container enquanto ele não aparece na lista. Quando a rolagem chega na posição dele, a linha segue com a lista.
> - Mostrar a foto do jogador (já existe, spec 099) e a logo do time dele em cada linha.
>
> A tela muda, então os artboards entram no canvas antes do build.

## Clarifications

### Session 2026-12-06 (owner's chat)

- Q: What is the owner's doubt? → A: The rank shown is right. The doubt is whether the values of his team's players are too low (a counting error on the live path) or just the team's real level. He also asked for the full scrollable list, with his own row pinned, and for photos and team logos.

### Session 2026-12-07 (defaults pending owner)

The owner said earlier to proceed with defaults. Each default below is open to change by the owner.

- Q: Which rows does the list hold? → A: Default pending owner: every player of the category's positions who has a season stat row with at least one game played, ordered as today (value descending, then last name, first name, id). The coach's own player is always in the list, even with no game played. Alternative not taken: every rostered player, zeros included. It would add about a thousand rows of zeros to the tackles list and nothing to read.
- Q: Which categories get a "Your player"? → A: Default pending owner: all twelve. Today only the quarterback, running back, wide receiver and kicker categories can have one, and the defensive and punting categories never do. The coach's player in a category is his team's player with the highest value in it. Alternative not taken: keep four. The pinned row would be missing on the defensive tabs without a reason the player can see.
- Q: How are ties ranked? → A: Default pending owner: as today, by position in the ordered list (no shared ranks), so the rank on the pinned row and in the list is the same number. The owner says the rank is right today, so the order does not change.
- Q: Who is highlighted? → A: Default pending owner: only the coach's player of that category gets the highlight and the "Your player" chip. Today every player of the coach's team in the top 10 gets both (`isOwn(player.teamId)` in `playerPerformance.tsx`), which makes the chip read as a team marker. Other players of the coach's team show their logo and nothing else.
- Q: What does the pinned row do while the coach's row is above the visible part (the list is scrolled past it)? → A: Default pending owner: it stays pinned at the bottom. The rule is "pinned while the row's own place is out of view", on either side.
- Q: Which language? → A: Default pending owner: English, as the rest of the Standings screen is today ("Your player", "Stat leaders", "No players found for this category"). Alternative not taken: Portuguese for the new strings. The issue does not ask to translate the screen.
- Q: Is "per game" shown in every category? → A: Default pending owner: yes, in every category, one decimal. Today it shows only on the yards categories.
- Q: Does the investigation rewrite stats already recorded? → A: Default pending owner: no. Games already played keep their stats (no backfill), unless the plan shows a safe and cheap rebuild from the saved `plays` rows. The plan states which.
- Q: What if the gap is in the engine? → A: The engine lives in the private repository `LuizHAP/redzoneboss-engine`. The finding is recorded in `research.md`, the orchestrator opens an issue there, and the screen work in this issue still ships.
- Q: Does the list need to be paged? → A: Default pending owner: the plan chooses between sending all rows of the selected category and windowing the rows on screen. It must keep the first paint of the tab close to today's and the scroll smooth on a phone. The spec fixes the result, not the mechanism.

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page Carreira, published 2026-12-07 (version 1796652754-f3ec):

- "Standings · Players, lista com rolagem, jogador fixo (RED-148)" (`PlayersScrollRed148.dc.html`): desktop, dark theme, list at the top, the coach's player (31st) pinned at the bottom of the scroll container.
- "Standings · Players, jogador no lugar dele (RED-148)" (`PlayersScrollRed148Inline.dc.html`): desktop, dark theme, scrolled so the coach's row flows in its real place, no pinned copy.
- "Standings · Players, celular 390 px, tema claro (RED-148)" (`PlayersScrollRed148Phone.dc.html`): phone, light theme, pinned state.

The boards use real 2026 names, teams and photos; the yardage is sample data (the local league has no played games).

The build follows those artboards. Where it differs, the plan says why.

## Findings in the code

Read on 2026-12-07. Paths are under `packages/`.

**The numbers (investigation 1)**

- Both ways of playing a game write season stats through `recordGameResult` (`league/src/domains/season/recordGameResult/recordGameResult.ts`), but the player stats come from two sources.
  - Instant and simulated games take them from the engine's stats tracker, in `league/src/services/instantGame/saveInstantGame.ts`.
  - Live games, which are the coach's own, rebuild them when the game ends from the saved `plays` rows, in `LiveGameStatsService.calculatePlayerStatsFromPlays` (`league/src/services/stats/liveGameStatsService.ts`), called from `gameFinalization/gameFinalization.ts`.
- When a play row has no player id, `autoAssignPlayer` and `getPlayerByPosition` (`league/src/services/stats/statsCalculators.ts`) give it to a player by position, which may not be the starter. Two counting paths are where values can diverge.
- The live and background play loop (`league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`, `playExecutionService.ts`) resolves skill plays through the shared engine. The clock a running play uses comes from `workerTimeouts.ts` (`runningClockSeconds`), measured at 31 to 42 seconds per play in RED-145. That may give fewer plays per game than the instant path.
- Nothing in the code proves a low count yet. The comparison in the Measurement section decides it.

**"Your player" and the list (investigation 2 and the screen)**

- `league/src/services/playerStatsTracker/findTeamPlayerLeaders.ts` keeps the first player of each position in the order the database returns, with no ordering. It then builds an entry for the quarterback, running back, wide receiver and kicker only. The touchdown categories copy the yards entry and its rank (`result.passingTouchdowns = result.passingYards`, and the same for rushing and receiving), so "Your player" in a touchdown tab is the yards leader's rank, not his rank in touchdowns.
- `calculateRank` in that file ranks through `DrizzlePlayerStatsRepository.findLeaders` (`league/src/repositories/stats/drizzlePlayerStatsRepository.ts`). That method knows eight stat types, takes the first 1000 rows, and orders with no tie-breaker. For field goals it throws "Invalid stat type", which the catch turns into rank `-1`. It also filters the position on the `players` table, not on the season roster (`rosterOf` with `rosterScopeOfSeason`) that the leaders list uses. The rank and the list can disagree.
- `findTeamPlayerLeaders` returns a player only when he is not in the top 10 (`isInLeaders`). It runs one query per stat row (N+1) and logs to the console.
- `website/game/server/data/stats/getLeaders.ts` calls `getTopStatLeaders` (`league/src/services/playerStatsTracker/playerStatsTracker.ts`) with `LEADERS_SHOWN = 10`, then `findTeamPlayerLeaders`. `readStandingsTab.ts` calls it for the tab.
- `getTopStatLeaders` selects the player and the team (`teamName`, `teamCity`, `teamAbbreviation`, the two colors) but neither `players.photoUrl` nor `teams.logoUrl`. Its twelve queries all use the same limit.
- The screen is `website/game/components/standings/playerPerformance/playerPerformance.tsx` (the category chips, `Top 10 this season`, the list, then a "Your player" block under it) and `components/leaderRow/leaderRow.tsx`. The row already draws `TeamMark` (`components/team/teamMark/teamMark.tsx`), which draws the team's logo when it has a `logoUrl` and falls back to the colored badge. As the leaders carry no `logoUrl`, every row shows the badge today.
- The photo already exists: `players.photoUrl` (spec 099), drawn by `components/roster/playerPhoto/playerPhoto.tsx` with `lib/roster/playerPhotoUrl.ts` (its fallback is the jersey number; this screen asks for initials, see FR-014, so the component needs a fallback choice or a sibling). The row links to the player's page (spec 110).
- `statCategories.ts` lists twelve categories. `interceptions` reads the `defensiveInterceptions` stat.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The coach can trust the numbers of his own team's players (Priority: P1)

A coach sees his quarterback far below the rest of the league and wants to know if that is the team's real level or a counting error. The work compares his live games with the same matchups played instantly. If the live path loses plays or stats, it is fixed here, so a live game and an instant game of the same matchup give comparable numbers, and every yard of a live play lands on the player who made it.

**Why this priority**: it is the owner's doubt. A screen that lists numbers nobody trusts is not worth polishing.

**Independent Test**: simulate many games of the same pairs of teams through the live path (the AI deciding for both sides, so the coach's calls are out of it) and through the instant path, and compare per team per game the plays, the pass attempts, the passing yards and the rushing yards, and what each path writes to the season stats. Check also that the season stats written for a live game equal that game's own box score.

**Acceptance Scenarios**:

1. **Given** the same pairs of teams, **When** many games are played through the live path and through the instant path, **Then** the plays, pass attempts, passing yards and rushing yards per team per game of the two paths are within the band the plan sets, or the gap is recorded and explained in `research.md`.
2. **Given** a live game that ends, **When** its season stats are written, **Then** the sum of each player's season stats gained from that game equals what the game's own box score shows for him.
3. **Given** a live game with a play row that has no player id, **When** its stats are rebuilt, **Then** the yards go to the player who made the play, or, if the row cannot say who, the gap is recorded and the play is counted for the team, never for another player by chance.
4. **Given** the gap comes from this repository (stats attribution, plays that never reach the stats, a clock that runs faster per play in live games), **When** this issue is done, **Then** the live path is fixed and a test fails without the fix.
5. **Given** the gap comes from the engine, **When** this issue is done, **Then** it is recorded in `research.md`, and the orchestrator opens an engine issue; the screen stories still ship.
6. **Given** games already played with the old counting, **When** this issue ships, **Then** their stats stay as recorded, unless the plan shows a safe and cheap rebuild.

---

### User Story 2 - The full list in a scroll container with my player pinned (Priority: P1)

The coach opens Standings, Players, picks a category, and sees every player of it in a box of fixed height that scrolls. His own player's row stays at the bottom of the box while his place in the list is out of view, so he always sees where he stands. When he scrolls to his place, the row flows with the list. When he is in the visible top, nothing is pinned.

**Why this priority**: it is the screen change the issue asks for.

**Independent Test**: on a league with a season of stats, open the tab and check the number of rows against the number of players with stats in the category; check the pinned row appears when the coach's player is below the visible part, goes away when the scroll reaches him, and never appears when he is in the first rows. Do it on a phone width and on a desktop width, in both themes.

**Acceptance Scenarios**:

1. **Given** a category with more players than fit in the box, **When** the tab opens, **Then** the box holds every player of the category and scrolls inside, and the page itself does not grow with the list.
2. **Given** the coach's player is below the visible rows, **When** the tab opens, **Then** his row is pinned at the bottom of the box, with his rank, value and per game, highlighted.
3. **Given** the pinned row, **When** the scroll reaches his place in the list, **Then** the pinned copy goes away and the row in the list is the highlighted one.
4. **Given** the coach's player is among the visible rows at scroll top, **When** the tab opens, **Then** there is no pinned copy.
5. **Given** the list is scrolled past the coach's place, **When** his row is above the visible part, **Then** the pinned row shows at the bottom.
6. **Given** the coach changes the category chip, **When** the new list shows, **Then** it is at scroll top and the pinned row follows the new category's rule.
7. **Given** the coach's team has no player with a stat in the category, **When** the tab opens, **Then** no pinned row shows and the list still shows.
8. **Given** a row, **When** it is clicked or opened with the keyboard, **Then** it opens the player's page as today (spec 110), the pinned row included.
9. **Given** a screen reader or the keyboard, **When** the coach moves through the list, **Then** the pinned row is not read or focused a second time, and the scroll box can be scrolled with the keyboard.

---

### User Story 3 - Each row shows the player's photo and the team's logo (Priority: P2)

Each row shows the player's photo (initials when there is none or it fails to load), the team's logo and abbreviation, the rank, the value and the per-game value. The same row is used in the list and in the pinned copy.

**Why this priority**: the list works without it, but the issue asks for it and the data (spec 099) already exists.

**Independent Test**: open the tab with players that have a photo and a logo, and with players that have neither, and check each row.

**Acceptance Scenarios**:

1. **Given** a player with a photo, **When** his row shows, **Then** the photo shows in a circle before his name, requested already resized.
2. **Given** a player with no photo or a photo that fails to load, **When** his row shows, **Then** his initials show in the same circle and no broken image shows.
3. **Given** a team with a logo, **When** a row of its player shows, **Then** the logo shows for the theme in use, with the team's abbreviation next to it; **Given** a team with no logo or a broken one, **Then** the colored badge shows, as today.
4. **Given** a phone width, **When** a row shows, **Then** the name is cut with an ellipsis before it pushes the value off the row.

---

### User Story 4 - "Your player" is the right player in every category (Priority: P2)

The coach's player of a category is his team's player with the highest value in that category, ranked among every player of the league in that category for the season roster. Touchdown categories are ranked by touchdowns, not by the yards entry.

**Why this priority**: the pinned row in Story 2 shows this player, and today he can be the wrong one.

**Independent Test**: build a season where the coach's team has a starter and a backup quarterback, with the backup first in the database's order; check the starter is picked. Check a touchdown category with a rank that differs from the yards rank.

**Acceptance Scenarios**:

1. **Given** the coach's team has two quarterbacks, **When** the passing yards tab shows, **Then** "Your player" is the one with more passing yards, whatever the database's order.
2. **Given** a player who is 31st in passing yards and 12th in passing touchdowns, **When** the passing touchdowns tab shows, **Then** his pinned rank is 12, not 31.
3. **Given** the coach's kicker, **When** the field goals tab shows, **Then** his rank is a real rank, not missing.
4. **Given** the tackles, sacks, interceptions, extra points and punt yards tabs, **When** each shows, **Then** it has a "Your player" row when the coach's team has a player in that category.
5. **Given** two players tied on the value, **When** they are ranked, **Then** the order is the list's order and the pinned rank equals the rank of the same row in the list.
6. **Given** the list and the rank, **When** a player is on the season roster but not on the `players` table's current team, **Then** the list and the rank agree, because both read the season roster.

### Edge Cases

- **No stats yet (week 1, before a game).** The tab says there are no players for the category, as today, and no pinned row shows.
- **The coach's player has no game played.** He is in the list at his rank with value 0 and `0.0` per game, and shows pinned when he is below the visible rows. If the category has no stat row for him at all, his rank shows as a dash.
- **A player changed teams in the season.** The row shows the team he is on in the season's roster, as the list does today.
- **The coach's team has no logo, or the player no photo.** Fallbacks of Story 3.
- **A category with one row.** The pinned row never shows for a row that is already visible.
- **A phone in portrait and landscape.** The box height is fixed for each, and the pinned row never covers more than one row's height of the list.
- **Light and dark theme.** Both are drawn; the logo follows the theme as everywhere else.
- **Reduced motion.** The switch between pinned and in place does not animate.
- **Season changes.** The list and the pinned row read the same season as the screen.
- **A very long list.** Scrolling stays smooth on a phone; the plan states how (Clarifications).
- **A league with stats from the old counting.** Shown as recorded; no rewriting.

## Requirements _(mandatory)_

### Functional Requirements

**The numbers**

- **FR-001**: The work MUST compare, per team per game, the plays, pass attempts, passing yards and rushing yards of games played through the live path (the AI deciding for both sides) and through the instant path, over a number of games the plan sets so the difference can be read, using the same teams in both paths.
- **FR-002**: The work MUST compare what each path writes to the season stats, and whether the season stats gained from a live game equal that game's own box score. The comparison and its result MUST be recorded in `research.md`.
- **FR-003**: When the gap comes from this repository, the work MUST fix it so a live game and an instant game of the same matchup give comparable volumes (plays, attempts, yards), and so every live play's yards land on the player who made it. A play row that cannot name its player MUST NOT be given to another player by position.
- **FR-004**: When the gap comes from the engine, the work MUST record it in `research.md` with the evidence and MUST NOT patch the engine here.
- **FR-005**: Stats already recorded MUST NOT be rewritten, unless the plan shows a safe, cheap rebuild from the saved `plays` rows and the owner agrees.
- **FR-006**: Every fix of FR-003 MUST ship with a test that fails without it, as the repository's bug-fix policy asks.

**"Your player"**

- **FR-007**: For each of the twelve categories, "Your player" MUST be the coach's team player with the highest value in that category, with the list's tie-break (last name, first name, id) deciding a tie. It MUST NOT depend on the order the database returns.
- **FR-008**: The touchdown categories MUST rank by touchdowns. No category may copy another's entry or rank.
- **FR-009**: The rank MUST be the player's position among every player of the category for the season, on the season roster that the list uses, with the list's own ordering, so the pinned rank equals the rank of the same row in the list. A rank MUST NOT be `-1` or missing for a player with a stat row.
- **FR-010**: The coach's player MUST be returned whether or not he is in the visible top; the screen decides what to pin (FR-012).

**The list and the pinned row**

- **FR-011**: The tab MUST show every player of the selected category who has at least one game played (and the coach's own player), in the list's order, inside a container of fixed height that scrolls. The "Top 10 this season" text MUST change to a text that says the whole list.
- **FR-012**: The coach's row MUST be pinned at the bottom of the container while his place in the list is outside the container's visible part, above or below. When the scroll brings his place into view, the pinned copy MUST go away and the row in the list MUST be the highlighted one. When he is in the visible rows at scroll top, no pinned copy shows.
- **FR-013**: The coach's player MUST be the only highlighted row, with the "Your player" chip, in the list and in the pinned copy. Other players of the coach's team MUST NOT be highlighted.
- **FR-014**: Each row MUST show the player's photo in a circle before his name (his initials when he has no photo or it fails to load, with no broken image), the team's logo and abbreviation, the rank, the value and the per-game value. The photo MUST be requested already resized, as spec 099 does. The per-game value MUST show for every category, with one decimal.
- **FR-015**: The leaders read MUST carry each player's `photoUrl` and each team's `logoUrl`. The row MUST draw the logo with `TeamMark` and the photo with the roster's photo component or one that shares its fallback.
- **FR-016**: Every row, the pinned one included, MUST open the player's page as today (spec 110), counting the visit as coming from the Standings.
- **FR-017**: The pinned copy MUST NOT be read twice by a screen reader or focused a second time by the keyboard. The scroll container MUST be reachable and scrollable by keyboard and labelled.
- **FR-018**: The tab MUST work at 360 pixels wide and on a desktop, in both themes, with no horizontal scroll. The pinned row MUST NOT hide more than its own height of the list.
- **FR-019**: The tab's first load MUST stay close to today's, and scrolling MUST stay smooth on a phone. The plan names the mechanism (one read per selected category, windowed rows, or both) and the budget it measures.
- **FR-020**: Changing the category MUST reset the scroll to the top and show the pinned row of the new category.

**Tests**

- **FR-021**: Every requirement above MUST have a test that fails without the change (constitution II): the choice of the starter over a backup, the touchdown ranks, the kicker's rank, the roster used in the rank, the photo and logo with and without a link, the scroll and pin logic, the highlight of only one row, and the accessibility of the pinned copy.
- **FR-022**: The files MUST respect the repository's style guide (200 lines for components, 150 for services, no barrel files). `findTeamPlayerLeaders.ts` is split by what it does rather than extended with more copies of its blocks.

### Key Entities

- **Stat category**: one of the twelve entries of `statCategories.ts`; each has a stat, a label and the positions that count in it.
- **Leader row**: a player's place in a category for the season: rank, value, per game, games played, photo, team, logo.
- **Your player**: the coach's team's leader row for a category, picked by the highest value. Never stored.
- **Pinned row**: the copy of that row held at the bottom of the scroll container while its place is out of view.
- **Live and instant paths**: the two ways a game is played and its stats are written (Findings).

## Measurement _(mandatory)_

- **Events**: none new, and no chart changes. The screen changes how rows are shown, not what the coach can do: each row still opens the player's page, and that open is already counted by `player_page_viewed` with `source` `standings` (spec 110) and by `feature_used` `player.page`. The engagement chart `player_pages_by_source` already shows it. If the owner wants to know whether the pinned row is used, the plan may add a `feature_used` entry (`standings.pinned_leader`) in `featureCatalog.ts`; the default is to add none.
- **Data check (the investigation)**: the plan simulates a meaningful number of games of the same teams through the live path (the AI deciding for both sides) and through the instant path, and compares per team per game the plays, pass attempts, passing yards, rushing yards and clock used per play, and what each path writes to the season stats, including whether a live game's season stats equal its box score. The method, the numbers and the verdict (this repository, the engine or no gap) are recorded in `research.md`.
- **After the merge**: no `/sync-dashboards` run is needed unless the plan adds the feature entry above.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: `research.md` holds the live-against-instant comparison and a verdict. The verdict is backed by numbers per team per game.
- **SC-002**: If the live path was at fault, then after the fix the live and instant paths give plays, passing yards and rushing yards per team per game inside the band the plan sets, and 100% of a live game's season stats equal its box score in tests.
- **SC-003**: In tests, "Your player" is the highest-valued player of the coach's team in all twelve categories, in every ordering the database may return, and its rank equals the rank of the same row in the list.
- **SC-004**: In screen tests, the list holds every player with a game played in the category, the pinned row shows only while the coach's place is out of view, and there is never a second copy in the accessibility tree.
- **SC-005**: In the running app at `localhost:3000/play/standings?tab=players`, checked against the artboards at 360, 390, 1280 and 1440 pixels in both themes, every row shows the photo (or initials) and the logo (or badge), and nothing overflows.
- **SC-006**: The first load of the tab is not noticeably slower than today's, by the budget the plan sets and measures on the league's real size.

## Assumptions

- **Player notes**: the feature is player-visible, so the header carries no `Player notes: none` line. There is no Home highlight line.
- **The rank is right.** The owner says so; the work keeps the order and only makes the rank and the list agree (FR-009).
- **The values may be right.** Green Bay was 3-2 and a little under the average in points, so the finding can also be "no gap". The screen work does not wait on it.
- **The engine is out of scope for code.** A gap found there becomes an issue in `LuizHAP/redzoneboss-engine`.
- **No backfill** by default (Clarifications).
- **Artboards** are drawn on the canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz) before the build, per the repository's workflow; the Design source is filled by the orchestrator.
- **The screen stays in English**, as it is today.
- **The category chips, the player's page and the other Standings tabs are unchanged.**
