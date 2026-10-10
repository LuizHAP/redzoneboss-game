# Feature Specification: The Game Inside the Site, at /jogar

**Linear**: RED-46 (https://linear.app/redzonegame/issue/RED-46/servir-o-jogo-no-mesmo-dominio-do-site-redzonebosscomjogar)

**Feature Branch**: `lpansarini/red-46-servir-o-jogo-no-mesmo-dominio-do-site-redzonebosscomjogar`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Linear RED-46, Servir o jogo no mesmo domínio do site
(redzoneboss.com/jogar), started with /start-issue on 2026-10-09; its scope was revised the same day,
before the spec (comment below)."

## Original Issue

**Title**: Servir o jogo no mesmo domínio do site (redzoneboss.com/jogar)

**Project**: Fundação técnica · **Milestone**: none · **Labels**: none · **Related**: RED-18, RED-44,
RED-45, RED-47; RED-52 (spike, created when the scope was revised)

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> Decidido em 2026-10-09: o jogo e o site ficam no mesmo domínio,
> [redzoneboss.com](http://redzoneboss.com), na conta da Vercel onde o domínio já está. O site
> ocupa a raiz (RED-44); o jogo fica sob um caminho, proposto `/jogar` (confirmar ao começar).
>
> Hoje o jogo assume que mora na raiz do domínio: o Vite gera os assets em `/`, o TanStack Router
> não tem `basepath`, e há links absolutos como `/dashboard` e `/login`. A RED-45 deixou o frontend
> publicável sozinho na Vercel, na raiz.
>
> ## Escopo
>
> - O frontend roda sob o caminho: `base` do Vite e `basepath` do TanStack Router vindos de uma
>   variável de build, com a raiz como padrão no dev.
> - Links e redirecionamentos absolutos do jogo respeitam o caminho, inclusive os redirects de
>   login do Supabase (URLs permitidas no projeto do Supabase).
> - Roteamento na Vercel: o domínio serve o site na raiz e o jogo em `/jogar/*`, com recarregar
>   qualquer tela do jogo funcionando. Decidir entre dois projetos (o site repassa `/jogar/*` para o
>   projeto do jogo, deploys independentes) e um projeto só (o build do site inclui o jogo).
>   Recomendação inicial: dois projetos.
> - `CORS_ORIGIN` do backend passa a ser `https://redzoneboss.com`.
> - README atualizado.
>
> ## Pronto quando
>
> - O jogo abre em `/jogar` num build de produção, navega e recarrega qualquer tela sem 404.
> - Login e logout funcionam sob o caminho.
> - O site continua em `/` sem mudança.
> - Testes, typecheck e lint passam.
>
> ## Depende de
>
> - RED-44 (o site no monorepo e na Vercel deste repo) e RED-18 (o backend hospedado), para ir ao
>   ar.

**Comment that changed the scope** (2026-10-09, verbatim):

> Escopo revisto em 2026-10-09, ao começar:
>
> - Site e jogo viram um app só: o app Next de `packages/website`. O jogo é reescrito como rotas do
>   Next (App Router) sob `/jogar`, sem Vite e sem TanStack Router, e o pacote `packages/frontend`
>   sai.
> - Um projeto e um deploy na Vercel (o de redzoneboss.com). Sai a recomendação de dois projetos.
> - `/jogar` é a área logada: quem não entrou cai no login do jogo, quem entrou cai na Central. A
>   tela inicial atual do jogo (Sign In to Start / About) sai, porque o site faz esse papel.
> - O site ganha um botão no header e no hero que leva ao jogo: "Jogar" sem sessão, "Continuar" com
>   sessão, lendo a sessão do Supabase no mesmo domínio.
> - O caminho fica `/jogar`.
> - O backend Express continua como está. Não ter backend separado vira um spike à parte.

## Clarifications

### Session 2026-10-09

Decided by the user when the issue was started, before the spec:

- Q: How do the site and the game connect? → A: within this issue: a button on the site leads to
  the game, `/jogar` is the logged-in area, and the game's current home page goes away.
- Q: Does the site know whether the visitor is signed in? → A: yes; the button says "Jogar" without
  a session and "Continuar" with one.
- Q: Which path? → A: `/jogar`.
- Q: One project or two? → A: one application and one published project for the site and the game,
  not two.
- Q: Mount the current game inside the site, or rebuild its screens on the site's framework? → A:
  rebuild every game screen as pages of the site's application now; the game's own router and build
  tool go away.
- Q: And a backend-free game? → A: out of scope; RED-52 is a spike on it. The game's server stays as
  it is.
- Q: Is the game open to players once it ships? → A: no, not yet (decided during implementation):
  a feature flag stored in the database keeps every `/jogar` address closed, and the site shows no
  game button, until the game is released.

## User Scenarios & Testing _(mandatory)_

The people involved are the visitor of the site, the player of the game (a visitor with an
account), and the developer, who builds and publishes one application instead of two.

### User Story 1 - From the site into the game (Priority: P1)

A visitor on redzoneboss.com finds a clear way into the game. Without an account session the button
reads "Jogar"; a returning player who is still signed in sees "Continuar" and goes straight back to
the game.

**Why this priority**: the site and the game share a domain only to be one product; without a way
in from the site, the game is unreachable for visitors.

**Independent Test**: open the site signed out, follow the button, sign in, and land in the
game; reopen the site signed in and follow "Continuar".

**Acceptance Scenarios**:

1. **Given** a visitor without a session on the site, **When** the page loads, **Then** the header
   and the hero show the game button labelled "Jogar" ("Play" in English).
2. **Given** that visitor follows the button, **When** `/jogar` opens, **Then** the game's sign-in
   screen shows, and after signing in the player lands on the Central (HQ), or on franchise
   selection if the player has no franchise yet.
3. **Given** a player with a session, **When** the site loads, **Then** the button reads
   "Continuar" ("Continue" in English) and leads straight to the Central.

---

### User Story 2 - The whole game works under /jogar (Priority: P1)

A signed-in player uses every screen of the game at its new address, exactly as before: the
Central, franchise selection, roster, schedule, standings, the live game, profile, help and about.

**Why this priority**: moving the game must not cost the player anything; every screen and action
of today has to be there.

**Independent Test**: go through every game screen under `/jogar`, reload each one and open each
one from a pasted link, comparing with the game before the change.

**Acceptance Scenarios**:

1. **Given** a signed-in player, **When** they open any game screen under `/jogar`, **Then** it
   shows the same content and actions as before the change.
2. **Given** a game screen, **When** the player reloads it or opens its address directly, **Then**
   the same screen shows, never a not-found page.
3. **Given** the live game, **When** the player plays it from the coin toss to the final score,
   **Then** plays, the scoreboard, the field, the play-by-play and the decisions behave as before.
4. **Given** a visitor without a session, **When** they open a game address directly, **Then** they
   go to the sign-in screen and, after signing in, to the screen they asked for.

---

### User Story 3 - Account in and out of the game (Priority: P1)

A visitor creates an account, signs in and signs out without leaving the game's area, and the
site follows the session.

**Why this priority**: the game's only sign-out today sits on the home page that this change
removes; without a new place, players cannot sign out.

**Independent Test**: sign up, confirm, sign in, sign out from a game screen, and check the site's
button after each step.

**Acceptance Scenarios**:

1. **Given** a new visitor, **When** they sign up under `/jogar`, **Then** the account is created as
   today, and any link the confirmation email carries brings them back under `/jogar`.
2. **Given** a signed-in player on any game screen, **When** they choose to sign out, **Then** the
   session ends and they land on the site's home page, whose button reads "Jogar" again.

---

### User Story 4 - One application to run and publish (Priority: P2)

The developer runs the site and the game together, builds them together and publishes them as one
project.

**Why this priority**: two applications for one product means two builds, two sets of settings and
two deployments that drift apart.

**Independent Test**: start the local development stack and use both the site and the game from
one address; build and check that one build output holds both.

**Acceptance Scenarios**:

1. **Given** the repository, **When** the developer starts local development, **Then** the site and
   the game run together from one address, alongside the game's server.
2. **Given** a build, **When** it finishes, **Then** one output serves the site at the root and the
   game under `/jogar`, and no separate game application remains.

---

### Edge Cases

- **Stale session**: the site may read a stored session that has expired; "Continuar" then leads to
  `/jogar`, which sends the visitor to sign in as it would without a session.
- **No franchise yet**: a signed-in player without a franchise lands on franchise selection, as
  after signing in today.
- **Old addresses**: the game was never public, so its old root addresses (`/dashboard`, `/login`)
  need no redirect; they show the site's not-found page.
- **Language**: the site stays bilingual and the button follows its language; the game stays in
  English.
- **Theme**: one theme preference for the domain; switching it in the site or in the game changes
  both, as both already stored it under the same key.
- **Server unreachable**: the game shows the errors it shows today when its server does not answer.
- **Game not released**: with the flag off, a visitor who types a game address gets the site's
  not-found page, and the site's header and hero show no button.
- **Search engines**: game addresses are a signed-in area and are not offered for indexing; the
  site's pages are indexed as today.

## Requirements _(mandatory)_

### Functional Requirements

**One application**

- **FR-001**: The site and the game MUST be one application, built and published together as one
  project: the site at the root of the domain and the game under `/jogar`.
- **FR-002**: Every game screen MUST be rebuilt as a page of that application, and the game's
  separate application (its own package, build and development server) MUST be retired.

**From the site into the game**

- **FR-003**: While the game is open (FR-017), the site's header and hero MUST show a button to the
  game, labelled "Jogar"/"Play"
  without a session and "Continuar"/"Continue" with one, in the site's current language.
- **FR-004**: The button MUST lead to `/jogar`. With a session, `/jogar` MUST open the Central, or
  franchise selection when the player has no franchise.

**Signed-in area**

- **FR-005**: `/jogar` and every game screen MUST require a session; without one the visitor goes
  to the game's sign-in screen and, after signing in, to the screen they asked for.
- **FR-006**: The game's current home page MUST be removed; `/jogar` never shows it.
- **FR-007**: Signing up and signing in MUST live under `/jogar` and work as today, and every link
  the authentication emails carry MUST lead back under `/jogar`.
- **FR-008**: A signed-in player MUST be able to sign out from every game screen; signing out MUST
  end the session for the site too and land on the site's home page.

**The same game**

- **FR-009**: Every game screen MUST keep its content, actions and look: the Central, franchise
  selection, roster, schedule, standings, the live game, profile, help and about, each at
  `/jogar/<screen>`.
- **FR-010**: Moving between game screens, going back and forward, and reloading or opening any game
  address directly MUST work without a not-found page.
- **FR-011**: Every behavior a game test covers today MUST stay covered by a test that asserts the
  same outcome for the player.
- **FR-012**: The site MUST look and behave as before, apart from the new button.
- **FR-013**: Game addresses MUST be marked as not for indexing by search engines.

**Around the game**

- **FR-014**: The game's server MUST accept the game's requests from the production domain
  (`https://redzoneboss.com`) and from local development; it does not change otherwise.
- **FR-015**: Local development MUST run the site and the game from one address, and the project's
  guides MUST describe the new setup.
- **FR-016**: Install, build, tests, type check, lint and format check MUST pass, with no test
  assertion loosened and no lint exemption added.

**Release**

- **FR-017**: A feature flag stored in the database MUST decide whether the game is open. While it
  is off, every `/jogar` address MUST answer as not found and the site MUST show no game button;
  while it is on, the game works as the requirements above describe. A flag that cannot be read
  counts as off.
- **FR-018**: The flag MUST start off in every database, the real project included. Opening or
  closing the game is a change to that row, with no code change and no deploy.

### Key Entities

- **Feature flag**: a named on/off switch in the database; the `game` flag opens or closes the
  game.
- **Session**: the signed-in state of a player, shared by the site and the game because they live
  on one domain; the site only reads it to label its button.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player with a session reaches the Central from the site's home page in one click.
- **SC-002**: Each of the game's screens opens directly from its address and on reload, with zero
  not-found pages.
- **SC-003**: Compared side by side with the game before the change, every screen shows the same
  content and actions; the only differences are the address, the removed home page and the new
  sign-out place.
- **SC-004**: The site's pages match the published site in both languages, apart from the new
  button.
- **SC-005**: One build and one publish step produce the site and the game; no separate game
  deployment exists.
- **SC-006**: Every workspace's tests pass, and every outcome a game test asserted before the
  change is still asserted after it.
- **SC-007**: With the flag off, every game address answers not found and the site shows no game
  button; turning the flag on opens the game without a deploy.

## Assumptions

- The game's screens keep their current English names under `/jogar` (`/jogar/roster`,
  `/jogar/schedule`); translating the game is out of scope.
- Signing out lands on the site's home page. The sign-out control sits in the game's header with
  its current style; the account menu designed for RED-43 comes later.
- The site and the game share one theme preference; each keeps its own switch (research R6).
- The site's analytics keeps covering the site's pages only; measuring the game is out of scope.
- The game's server, its address and its behavior stay as they are; RED-52 studies removing it.
- Going live still depends on RED-18 (hosting the game's server) and on adding the `/jogar`
  addresses to the real authentication project's allowed redirects, which is the user's step.
- The end-to-end browser tests move to the new addresses with the game.
- Rebuilding every screen is large; the plan may split the work into several deliveries inside this
  issue, each leaving the game playable.
- Working on the game locally means turning the `game` flag on in the local database; every
  `yarn db:reset` turns it off again, as in the real project.
