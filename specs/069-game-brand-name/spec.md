# Feature Specification: The Game Shows Its Own Name, Never "Endzone"

**Linear**: RED-69 (https://linear.app/redzonegame/issue/RED-69/jogo-ao-vivo-ainda-se-chama-endzone-live)

**Feature Branch**: `lpansarini/red-69-jogo-ao-vivo-ainda-se-chama-endzone-live`

**Created**: 2026-10-14

**Status**: Clarified

**Input**: User description: "Linear RED-69, started on 2026-10-14 right after RED-68 merged (PR #32,
15a252d). The owner said 'pode continuar'. The live game's bar still shows the project's old name,
'ENDZONE LIVE'; the game is called Redzone Boss."

## Original Issue

**RED-69: Jogo ao vivo ainda se chama "ENDZONE LIVE"**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Low · created
2026-10-13 · no comments · no relations.

> ## Contexto
>
> A barra do jogo ao vivo mostra "ENDZONE LIVE" (`broadcastHeader.tsx:35`), o nome antigo do
> projeto. O jogo se chama Redzone Boss.
>
> ## Pronto quando
>
> - Nenhum texto visível no jogo usa "Endzone". O nome interno do repositório e dos pacotes pode
>   continuar.

## Clarifications

### Session 2026-10-14 (facts found, and the owner's answers)

Facts found in the code and the local database (main at 15a252d). Every "endzone", in any case,
in the game's screens and in the text the backend sends to them:

- **The live game's bar** reads "ENDZONE LIVE", next to a pulsing "LIVE" badge that shows while the
  game runs. This is what the issue reports.
- **The live field** reads "(N yards to endzone)" under "Ball at …". That is the football term, not
  the old name, written as one word. The NFL writes "end zone", and so does the game's own
  play-by-play: 59 stored plays say "end zone" ("punts … into the end zone. Touchback."), none say
  "endzone".
- **The franchise tutorial's first step** is titled "Welcome to EndZone Simulator!". No screen shows
  the tutorial today, so the text never appears. The welcome modal and the quick start guide already
  say "Welcome to Redzone Boss!".
- **The backend** has a pass description "finds receiver in the endzone for a N yard TOUCHDOWN!" in
  an older play path. None of the 9,012 stored plays has it, so it doesn't reach the screen.
- **Internal names stay**, as the issue says: the package names, the repository, the local port
  file, a color token used as a class name, code identifiers (such as "yards to end zone" helpers)
  and code comments. None of them is visible.
- The game already calls itself Redzone Boss in the page title, the login and signup pages, the
  welcome modal and the quick start guide. The site at redzoneboss.com has no "Endzone" text.

The owner took the proposed answers on 2026-10-14 ("pode fazer o recomendado"):

- Q: What does the live bar read? → A: "REDZONE BOSS LIVE": the old name swapped for the game's, the
  broadcast's name and the pulsing LIVE badge kept as they are. Not chosen: "REDZONE BOSS" alone,
  since the badge already says live.
- Q: The football term on the field? → A: "(N yards to end zone)", the NFL's and the play-by-play's
  spelling, so no visible text reads "endzone". Not chosen: leaving it, since it isn't the old name.
- Q: The tutorial's title? → A: "Welcome to Redzone Boss!", like the welcome modal. It is the
  game's text with the old name and would show as soon as the tutorial is wired. Not chosen:
  leaving it while nothing shows it.
- Q: How is it kept from coming back? → A: a check over the game's own text (what it renders and the
  strings it shows, not identifiers, imports, class names or comments) fails when any of it contains
  "endzone" in any case. The live bar's test asserts the new name.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The live game shows the game's name (Priority: P1)

A coach starts a game and the live broadcast bar names the game they are playing, Redzone Boss, not
the project's old name.

**Why this priority**: it is what the issue reports and what showed in the promo video. The bar sits
at the top of the live game for the whole game.

**Independent Test**: the live bar, rendered on its own, reads "REDZONE BOSS LIVE" and no text in it
contains "endzone".

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** the live page shows its bar, **Then** the bar reads
   "REDZONE BOSS LIVE", with the pulsing LIVE badge beside it as before.
2. **Given** a paused game, **When** the bar shows, **Then** it reads "REDZONE BOSS LIVE" and no LIVE
   badge, as before.

---

### User Story 2 - No other text in the game says "endzone" (Priority: P2)

Everything the game shows or will show reads without "endzone": the football term is spelled "end
zone", and the tutorial welcomes the coach to Redzone Boss. A check keeps the old name from coming
back.

**Why this priority**: the issue's done-when covers every visible text, not only the bar. These are
smaller places, one of them not shown yet.

**Independent Test**: the live field reads "(N yards to end zone)"; the tutorial's first step reads
"Welcome to Redzone Boss!"; the check over the game's text finds no "endzone".

**Acceptance Scenarios**:

1. **Given** the field shown in a live game with the ball at the own 25, **When** the field shows
   the ball's position, **Then** it reads "(75 yards to end zone)".
2. **Given** the franchise tutorial, **When** its first step is read, **Then** its title is "Welcome
   to Redzone Boss!".
3. **Given** a change that puts "Endzone" (any case) back in a text the game shows, **When** the tests
   run, **Then** the check fails and names the file and line.

### Edge Cases

- The internal name inside a class name, an import or an identifier (`endzone-primary`,
  `@endzone/shared`, `yardsToEndzone`) is not text the coach sees: the check ignores it.
- A comment that uses the football term ("defending left endzone") is not shown: the check ignores
  it.
- "Redzone" and "red zone" contain "zone" but not "endzone": they never trip the check.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The live game's bar MUST read "REDZONE BOSS LIVE" instead of "ENDZONE LIVE". The LIVE
  badge keeps its behavior.
- **FR-002**: The live field MUST write the football term as "end zone": "(N yards to end zone)".
- **FR-003**: The franchise tutorial's first step MUST be titled "Welcome to Redzone Boss!".
- **FR-004**: A check MUST fail when any text the game shows or holds to show contains "endzone" in
  any case, ignoring identifiers, imports, class names and comments.
- **FR-005**: Each change MUST ship with a test that fails without it.
- **FR-006**: Internal names (packages, repository, port file, color token, identifiers, comments)
  MUST stay as they are.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 0 texts in the game read "endzone", in any case, counted by the check.
- **SC-002**: The live bar reads "REDZONE BOSS LIVE" in the running game, in both themes.
- **SC-003**: 3 of 3 changed texts (bar, field, tutorial) have a test that fails on today's code.

## Assumptions

- The game's text stays in English, like the rest of the game.
- The name is written "Redzone Boss" in sentence text and in capitals where the text is already in
  capitals, as the site's wordmark and the game's page title do.
- Out of scope: internal names; the backend's unused "in the endzone" pass description; the site;
  the live page's layout and whether the field starts shown (RED-70); any logo or wordmark design.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 14/10/2026: vale a resposta
proposta nas três.

1. **Nome na barra do jogo ao vivo:** "REDZONE BOSS LIVE" (troca direta do nome antigo) ou só
   "REDZONE BOSS", já que o selo LIVE pulsando ao lado já diz que está ao vivo? ("REDZONE BOSS
   LIVE".)
2. **Termo de futebol no campo:** o campo mostra "(75 yards to endzone)". Não é o nome antigo, é o
   termo do jogo escrito junto. Passo para "end zone", como a NFL e o próprio play-by-play escrevem,
   para nenhum texto visível conter "endzone"? (Sim.)
3. **Tutorial que ainda não aparece:** o primeiro passo do tutorial de escolha de time diz "Welcome to
   EndZone Simulator!", mas nenhuma tela mostra esse tutorial hoje. Troco para "Welcome to Redzone
   Boss!", como o modal de boas-vindas? (Sim, para o nome antigo não voltar quando ele for ligado.)
