# Feature Specification: Season-End Share Card with a Tracked Link

**Linear**: RED-133 (https://linear.app/redzonegame/issue/RED-133/card-compartilhavel-de-fim-de-temporada-com-link-rastreado)

**Feature Branch**: `lpansarini/red-133-card-compartilhavel-de-fim-de-temporada`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-133: Card compartilhável de fim de temporada com link rastreado. A season-end card drawn with `next/og` in two sizes (1080×1080 and 1080×1920), with a neutral look: no NFL logos or marks, the team shown by its city only (spec 057's city-only model), and the fixed footer 'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times'. A public card page with an unguessable id, Open Graph tags and a 'Jogar' button. 'Baixar' and 'Copiar link' on the season-end screen. The player can delete the card, and its link then answers not-found. The link carries `utm_source=card` and the campaign id. Events `card_generated`, `card_shared`, `card_link_opened`. Tests for the forbidden-names list, the image endpoint (status, type, size) and the deletion."

**Home highlight**: Mostre sua temporada — Ao fim de cada temporada, crie um card com sua campanha e compartilhe o link com os amigos.

## Original Issue

**RED-133: Card compartilhável de fim de temporada com link rastreado**

Project: Modo Carreira · Labels: Feature · Priority: Medium · Milestone: none · one comment (below),
which set the neutral look and rewrote the scope.

> ## Contexto
>
> O resultado do jogador não sai do jogo, e a aquisição orgânica depende de algo que ele queira mostrar. O ranking já existe. Decisão do fundador: o card usa **versão neutra, sem logos reais da NFL** nem outras marcas de terceiros.
>
> ## Escopo
>
> - Imagem gerada no fim da temporada com `next/og` (`ImageResponse`, já no Next 16, sem dependência nova), em formato quadrado e vertical (1080 x 1080 e 1080 x 1920) para feed e stories.
> - **Visual neutro:** paleta e marca do Redzone Boss, fundo liso ou geométrico, tipografia da marca. Sem logo, escudo, mascote, apelido de time, cores oficiais de franquia, palavra "NFL" ou imagem de jogador.
> - **O que mostrar:** nome de usuário do técnico (já público no ranking), temporada (ano), campanha (V-D-E), resultado (por exemplo "campeão", "eliminado nas semifinais da conferência"), posição no ranking de técnicos, pontos a favor e contra, e o time **somente pela cidade** (modelo "só cidade" da spec 057, risco mínimo; duas franquias na mesma cidade usam a sigla da cidade já existente no jogo). Sem nomes de jogadores.
> - Rodapé fixo: "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times" e o endereço do site.
> - Página pública do card (identificador não adivinhável) com metadados Open Graph e botão "Jogar". Botões "Baixar" e "Copiar link" na tela de fim de temporada. O jogador pode apagar o card (o link passa a dar not-found).
> - O link carrega `utm_source=card` e o identificador da campanha, reaproveitando a captura de origem existente.
>
> ## Critérios de aceite
>
> - O card aparece ao fechar a temporada e é legível no celular (teste visual em 360 px).
> - Teste que garante a ausência de marcas: o gerador não importa logos de time nem nome de apelido; uma lista de nomes proibidos (apelidos de times, "NFL") falha o teste se aparecer no texto do card.
> - A página pública não mostra e-mail nem dado pessoal além do nome de usuário já público.
> - O link abre a página de entrada e mantém a origem até o cadastro.
> - Eventos `card_generated`, `card_shared`, `card_link_opened`, no catálogo do PostHog.
> - Teste do endpoint de imagem (status, tipo, tamanho) e da exclusão.
>
> ## Esforço e riscos
>
> P a M (3 a 5 dias; M com página pública, formatos e exclusão). Riscos: mesmo neutro, a cidade de uma franquia real liga o card à NFL, então o rodapé "sem vínculo" é obrigatório; spam de links; imagem lenta (cachear). Não é análise jurídica, o risco residual é do fundador. Sem decisão pendente de marca.
>
> ## Dependências
>
> [RED-127](https://linear.app/redzonegame/issue/RED-127/prospeccao-atribuicao-de-cadastros-por-fonte-so-o-que-faltar): reaproveita a mesma captura de origem; combinar para não duplicar. [RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas) (em revisão): o botão fica no bloco de fim de temporada da Central; começar depois do merge dela ou usar a tela atual de fim de temporada. Eventos seguem a [RED-130](https://linear.app/redzonegame/issue/RED-130/funil-de-retencao-eventos-de-uso-e-utm-de-primeira-visita-na-conta). Pode ser feito sem a [RED-132](https://linear.app/redzonegame/issue/RED-132/liga-leve-grupo-de-amigos-por-codigo-com-ranking-do-grupo).

Comment, 2026-11-26:

> Decisão do fundador (2026-11-26, via CEO): o card compartilhável usa **versão neutra, sem logos reais da NFL** (como o Brasileirinho FC, sem marcas de terceiros). Escopo e critérios abaixo foram ajustados; o card está pronto para um executor externo.
>
> Base: a spec 057 já registrou que nomes, apelidos, logos e cores de times são marcas, e que o modelo "só a cidade" tem risco mínimo (o fundador escolheu esse modelo para os prints do site). O card segue o mesmo critério. Esta não é uma análise jurídica; o risco residual fica com o fundador.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, taking the most conservative
reasonable reading. The owner confirms or changes each one before `/speckit-plan`.

- Q: When is the card made: by itself when the season ends, or when the player asks? → A: When the
  player asks. The season-end block appears with the season (the acceptance's "aparece ao fechar a
  temporada") and offers "Create card". No public page with the player's username exists until the
  player creates one. After a deletion the button comes back (FR-004). Decided unattended; owner to
  confirm.
- Q: How many cards per season? → A: One live card per career season. Creating it again after a
  deletion makes a new card with a new id; the old link stays not-found (FR-005). Decided
  unattended; owner to confirm.
- Q: Is the deletion a hard delete? → A: Yes. The card's row goes; nothing of its content is kept.
  The page and the image answer not-found at once. A copy of the image a CDN already holds stops
  within 10 minutes at most (FR-020). Decided unattended; owner to confirm.
- Q: How is creation limited against spam? → A: Live cards are bounded by the unique card per career
  season. Churn (create, delete, create) is capped at 10 creations per account per rolling 24 hours,
  counted on the server so the count survives a deletion. The card page is `noindex` and stays out
  of the sitemap (FR-006, FR-016). Decided unattended; owner to confirm.
- Q: In which language? → A: The card, its public page and the page's metadata are in Portuguese:
  they are shared publicly and the site is in Portuguese. The buttons on the season-end block are
  in English, like the rest of the game's screens ("Create card", "Download", "Copy link", "Delete
  card"). Decided unattended; owner to confirm.
- Q: Two franchises share a city (New York, Los Angeles). How does the card tell them apart? → A:
  With spec 057's city-only table (`packages/tools/src/db/demoLeague/demoTeams.ts`), which already
  split them: the second New York team is "New Jersey" and the second Los Angeles team is "Orange
  County". The game's own abbreviations (NYG, NYJ, LAR, LAC) are not used: spec 057 counts real
  abbreviations as marks. The alternative the issue's wording allows is the city plus 057's city
  abbreviation ("New York · NYC" and "New York · NJE"); the owner picks (FR-009). Decided
  unattended; owner to confirm.
- Q: Which coach ranking position? → A: The coach's position on the career board at the moment the
  card is made, frozen on the card. A coach not on the boards (left the ranking, admin, no points)
  gets a card without the ranking line (FR-008). Decided unattended; owner to confirm.
- Q: The card says the result. The game says "Super Bowl champions" and "Out in the Wild Card
  round". → A: The card uses its own neutral Portuguese phrases, never the game's labels: "Super
  Bowl" is a mark (FR-010). Decided unattended; owner to confirm.
- Q: The fixed footer itself says "NFL", which the forbidden list bans. → A: The forbidden-names
  test checks every text the card writes except the fixed footer, and a separate assertion checks
  the footer word for word (FR-024). Decided unattended; owner to confirm.
- Q: A coach who left the ranking has no public username. Does the card still show it? → A: Yes.
  The coach creates and shares the card themselves, and the block says before creation that the
  card shows the username and is public to anyone with the link (FR-003). Decided unattended; owner
  to confirm.
- Q: Which campaign id does the link carry? → A: `utm_source=card`, `utm_medium=share` and
  `utm_campaign=season-<year>` (for example `season-2027`). These are the three values the account
  origin keeps (`lib/campaign/readAccountOrigin.ts`). The card's own id is in the address's path, so
  one card can still be told apart (FR-014). Decided unattended; owner to confirm.
- Q: Where can the player delete a card after the next season starts and the season-end block is
  gone? → A: On the card's public page, which shows "Apagar card", "Baixar" and "Copiar link" only to
  its signed-in owner. A list of the player's cards on the profile is out of scope (FR-018).
  Decided unattended; owner to confirm.
- Q: Does deleting a card send an event? → A: Yes, `card_deleted` (server), beside the issue's three
  events, so the owner sees cards that players regret (Measurement). Decided unattended; owner to
  confirm.

### Session 2026-11-28 (plan questions Q1 to Q3)

The owner was away during the build; each answer below was decided unattended and the owner
confirms or changes it.

- Q1: The New Orleans abbreviation is `NO` and the ranking line says "12º no ranking de técnicos".
  How does the forbidden-names test (FR-024) match? → A: The 32 abbreviations are matched
  case-sensitively, as whole words, on the text as drawn (each line with the image's uppercase
  transform when the card draws it in capitals). The 32 nicknames, "NFL", "AFC", "NFC" and "Super
  Bowl" are matched case-insensitively, as whole words. A drawn "NO" still fails; the Portuguese
  "no" passes. The ranking line keeps "no ranking de técnicos". Decided unattended; owner to
  confirm.
- Q2: The Central's phone artboard draws the preview 326 px wide, where 36 px on the card is under
  12 px. → A: The artboard's phone preview stays as drawn (a thumbnail). SC-005 is measured on the
  public page, where the card is full width, and on the downloaded image. Decided unattended; owner
  to confirm.
- Q3: The Design source section said no artboard existed. → A: It now lists the published
  artboards (below). Decided unattended; owner to confirm.

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira".
Published artboards the build follows: `SeasonCard` (with `SeasonCardSemis`, `SeasonCardMissed`,
`SeasonCardStory`), `SeasonCardPage` (with `SeasonCardPagePhone`, `SeasonCardPageView`) and
`CentralSeasonCard` (with `CentralSeasonCardDesktop`, `CentralSeasonCardPhone`). The list below is
the brief they were drawn from:

- "Card da temporada · quadrado 1080×1080 (RED-133)": the feed card.
- "Card da temporada · vertical 1080×1920 (RED-133)": the stories card.
- "Card da temporada · página pública, desktop (RED-133)": visitor view, with "Jogar".
- "Card da temporada · página pública, celular 360 px (RED-133)": visitor view, and the owner's view
  with "Baixar", "Copiar link" and "Apagar card".
- "Central · fim de temporada com o card (RED-133)": the season-complete week card before creation
  ("Create card") and after it (preview, "Download", "Copy link", "Delete card", the delete
  confirmation), on desktop and on a 360 px phone.

The card's artboards show at least a champion, an eliminated team and a team out of the playoffs,
with and without the ranking line, and the longest city name ("Orange County").

## Findings in the code

What the spec builds on, read on 2026-11-28 on `origin/main` (`81a11366`):

- **Where the season ends for the coach.** `closePlayoffRound`
  (`packages/league/src/services/season/stages/closePlayoffRound.ts`) sets the career season's
  status to `completed` after the final and answers `season_completed`. The actions `advanceWeek.ts`
  (`game/server/actions/season/`) and `watchRound.ts` (`game/server/actions/watch/`) reach it and
  send `season_completed` through `sendSeasonTransition.ts`. Each career has its own `seasons` row
  per year (`seasons.career_id`, unique with `year`).
- **The season-end screen after RED-128.** On the Central, `WeekGameCard`
  (`game/components/hq/weekGameCard/weekGameCard.tsx`) shows `SeasonCompleteView`
  (`components/seasonCompleteView/seasonCompleteView.tsx`) while `weekCard.state` is
  `seasonComplete` and `snapshot.seasonResult` is set: the champion, "Your season" with the record,
  the seed and the finish, the team's playoff run, and `StartSeasonAction`. It stays until the coach
  starts the next season (`startNextSeason.ts`). `SeasonHonors` sits in the phase blocks below
  (`hqPage/components/hqContent/hqContent.tsx`). This is the issue's "bloco de fim de temporada".
- **The season's facts.** `HubSeasonResult` (`packages/shared/src/types/hub.ts`) carries `year`,
  `teamFinish` (`wild_card`, `divisional`, `conference`, `super_bowl`, `champion` or `missed`) and
  `teamSeed`. `team_stats` (`packages/database/src/schema/seasons.ts`) holds `wins`, `losses`,
  `ties`, `points_for` and `points_against` per team and season. `recordLabel`
  (`game/lib/career/recordLabel.ts`) writes W-L-T with the tie always shown. `playoffFinishLabel`
  and `ROUND_NAMES` (`packages/shared/src/constants/roundNames.ts`) say "Super Bowl" and "Wild
  Card round", so the card cannot reuse them.
- **The coach ranking (RED-19).** `loadRankingBoards`
  (`packages/league/src/services/ranking/loadRankingBoards.ts`) builds the week, season and career
  boards and finds a coach's own row even outside the first 100. Admins and coaches with
  `users.show_in_ranking` false are on no board (`repositories/ranking/rankingRows.ts`). The page
  `/ranking` is public and shows `users.username`, which is unique and cannot be changed today.
- **City-only model (spec 057).** `packages/tools/src/db/demoLeague/demoTeams.ts` maps each of the
  32 team ids to a city or region and a three-letter city abbreviation: `team-nyg` New York (NYC),
  `team-nyj` New Jersey (NJE), `team-lar` Los Angeles (LAX), `team-lac` Orange County (ORA). It lives
  in the tools package, which the site does not import. `findRealMarks.ts` and `readRealMarks.ts`
  in the same folder build the real-mark lists (nicknames, abbreviations, stadiums) from
  `packages/tools/src/db/seeds/data/teams`. `game/lib/teamNames/teamNames.ts` treats a team whose
  name equals its city as city-only.
- **Origin capture (RED-130).** `components/accountOriginCapture/accountOriginCapture.tsx` keeps the
  first visit's `utm_source`, `utm_medium`, `utm_campaign` and referrer domain in a cookie
  (`lib/campaign/accountOriginCookie.ts`), and the server stores it on the account at signup. It
  is mounted in `app/(site)/layout.tsx`, `app/ranking/layout.tsx` and
  `game/components/playerGameShell/playerGameShell.tsx`. **It sits behind
  `ACCOUNT_ORIGIN_ENABLED = false`** (`lib/campaign/accountOriginSwitch.ts`, pinned by a test) until
  the founder approves the privacy text. So today `utm_source=card` reaches PostHog's own first-visit
  properties (`$initial_utm_source`, `$session_entry_utm_source`) but is not stored on the account.
  RED-127 is still in the backlog.
- **next/og.** Next is 16.4.6 (`packages/website/package.json`). Nothing in the site uses
  `next/og` or `ImageResponse` today. The site's share image is a static file
  (`public/brand/share-pt.png`, used in `app/(site)/page.tsx`'s `openGraph`).
- **Brand.** Fonts are Oswald (display) and Barlow (text), loaded through `next/font/google` in
  `components/siteShell/siteShell.tsx` and the game's layouts. `next/og` needs the font files
  themselves, and none is in the repository. The palette is in `tailwind.config.ts` (`site`: page
  near-black reds, text `#f3eaea`, red `#dc2626`, amber `#fbbf24`). The wordmark is
  `public/brand/wordmark-dark.svg` and `wordmark-light.svg`.
- **Public routes.** `proxy.ts` gates only `/play` and `/admin` by the game's flag, so a page
  outside them stays public while the game is closed. `app/robots.ts` and `app/sitemap.ts` list what
  search engines see. The site runs on Vercel (`vercel.json`). `isGameOpen`
  (`lib/gameAvailability.ts`) reads the game's flag.
- **Career deletion.** `deleteCareers` (`packages/league/src/services/career/deleteCareers.ts`),
  used by the admin's restart (`game/server/actions/me/deleteOwnCareers.ts`), deletes every row of
  a user's careers through `careerDeletion/`. A new table tied to careers must join it.
- **Analytics.** `lib/analytics/eventProperties.ts`, `eventCatalog.ts`, `trackEvent.ts`,
  `game/server/analytics/captureServerEvent.ts`; dashboards in `lib/analytics/dashboards/`
  (acquisition, engagement, retention, retention funnel). `funnelChart` takes a step's property
  filter (`ChartStep.properties`).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The coach makes a card when the season ends and shares it (Priority: P1)

The season ends. On the Central, the season-end block offers "Create card". The coach creates it,
sees the square card, downloads the square or the stories version, and copies the link to paste in
a chat or a post.

**Why this priority**: it is the issue. A result that never leaves the game brings no one in.

**Independent Test**: on a career whose season is complete, create the card from the Central,
download both sizes and copy the link; a server test reads the stored card and
`serverEventsForTest('card_generated')`; a browser test with a mocked `trackEvent` checks
`card_shared`.

**Acceptance Scenarios**:

1. **Given** a career season just completed, **When** the coach opens the Central, **Then** the
   season-end block shows "Create card" and says the card shows their username and is public to
   anyone with the link.
2. **Given** the block, **When** the coach clicks "Create card", **Then** a card is stored, the
   block shows the square card with "Download" (square, stories), "Copy link" and "Delete card", and
   `card_generated` is sent once.
3. **Given** a card, **When** the coach clicks "Download" for a size, **Then** the browser saves a
   PNG of that size and `card_shared` is sent with `method: 'download'` and the size.
4. **Given** a card, **When** the coach clicks "Copy link", **Then** the clipboard holds the card's
   address with `utm_source=card`, `utm_medium=share` and `utm_campaign=season-<year>`, the button
   confirms it, and `card_shared` is sent with `method: 'copy_link'`.
5. **Given** the clipboard is refused, **When** the coach clicks "Copy link", **Then** the link is
   shown selected in a field to copy by hand, and no `card_shared` is sent.
6. **Given** a card already exists for this career season, **When** the coach reloads the Central,
   **Then** the block shows that card, not "Create card".
7. **Given** a 360 px phone, **When** the coach views the block and the card, **Then** every text
   on the card can be read without zooming.

---

### User Story 2 - A friend opens the link and is invited to play (Priority: P1)

A friend taps the shared link. A public page shows the card, a short line about the season and a
"Jogar" button. A chat app or a social network shows the card as the link's preview.

**Why this priority**: this is the acquisition half. Without the page, the card is a picture with
no way in.

**Independent Test**: request the card page without a session and check its status, its
Open Graph tags, its text and where "Jogar" leads; a browser test checks `card_link_opened`.

**Acceptance Scenarios**:

1. **Given** a card's link, **When** a visitor opens it, **Then** the page answers 200 with the
   square card, the line, "Jogar" and the fixed footer, in Portuguese.
2. **Given** the page, **When** its HTML is read, **Then** it has `og:title`, `og:description`,
   `og:image` (the square card, 1080×1080), `og:url` without UTM values, `twitter:card`
   `summary_large_image` and `robots` `noindex`.
3. **Given** the page, **When** its text and HTML are read, **Then** they hold no email, no account
   id, no name other than the username, and no team nickname, logo or official color.
4. **Given** the game is open, **When** the visitor taps "Jogar", **Then** they reach the game's
   entry (`/play`) with the same `utm_source`, `utm_medium` and `utm_campaign`.
5. **Given** the game is closed, **When** the visitor taps "Jogar", **Then** they reach the site's
   home with the same values, where the waiting list is.
6. **Given** a visitor whose first visit is the card's link, **When** they create an account later,
   **Then** PostHog's first-visit source of that person is `card`. With the account-origin switch
   on, the account also stores `card`; while it is off, it stores nothing (FR-015).
7. **Given** the page is opened, **When** it loads, **Then** `card_link_opened` is sent once, with
   `is_owner` true for the card's own coach and false for anyone else.

---

### User Story 3 - The coach deletes a card (Priority: P1)

The coach regrets a card. They delete it from the season-end block or from the card's page. The
link stops working.

**Why this priority**: the issue requires it, and a public page with a username needs a way out.

**Independent Test**: a server test creates and deletes a card, then requests its page and both
images: each answers 404, and the row is gone.

**Acceptance Scenarios**:

1. **Given** a card, **When** the coach clicks "Delete card" and confirms, **Then** the card's row
   is deleted, the block shows "Create card" again, and `card_deleted` is sent.
2. **Given** a deleted card, **When** anyone opens its page or its images, **Then** each answers
   404 with the site's not-found page (the page) or an empty 404 (the images).
3. **Given** the next season has started, **When** the coach opens the card's page signed in,
   **Then** they see "Apagar card", "Baixar" and "Copiar link"; a visitor or another coach does not.
4. **Given** another account, **When** it calls the delete action with the card's id, **Then** the
   server refuses and the card stays.
5. **Given** a card was deleted and made again, **When** the old link is opened, **Then** it still
   answers 404; the new card has a new id.

---

### User Story 4 - The card carries no third-party mark (Priority: P1)

Whatever the team and the result, the card shows the Redzone Boss brand only: no team nickname,
logo, official color, "NFL", "AFC", "NFC" or "Super Bowl", and no player name or picture.

**Why this priority**: it is the founder's condition for sharing anything at all.

**Independent Test**: a test renders the card's text for every team and every finish and checks it
against the forbidden list; a test reads the card's code and checks it imports no logo, no team
color and no nickname.

**Acceptance Scenarios**:

1. **Given** each of the 32 teams and each of the six finishes, **When** the card's text is built,
   **Then** none of the forbidden names appears in it, the fixed footer aside.
2. **Given** the card's code, **When** the test reads its imports and fields, **Then** it reads no
   `logoUrl`, no `primaryColor` or `secondaryColor`, no team `name`, no `TeamMark` and nothing under
   `public/teamLogos`.
3. **Given** any card, **When** it is drawn, **Then** its footer reads exactly "Redzone Boss, jogo
   independente, sem vínculo com a NFL ou seus times" followed by the site's address.

---

### User Story 5 - The owner reads whether cards bring people in (Priority: P2)

The owner opens the acquisition dashboard and sees cards created, shared by method, links opened by
visitors and how many of those visitors created an account within 7 days.

**Why this priority**: it tells the owner whether the feature works. It needs the events of the
stories above.

**Independent Test**: the catalog and chart tests pass with the new charts declared.

**Acceptance Scenarios**:

1. **Given** the declared dashboards, **When** `catalogCoverage.test.ts` runs, **Then** it passes
   with the four card events charted.
2. **Given** the merge, **When** `/sync-dashboards` runs, **Then** Redzone's PostHog shows the card
   charts on the acquisition dashboard.

---

### Edge Cases

- **A coach fired on Black Monday** (`recordWeekJob`, end of the regular season) leaves the career
  before the season completes. No season-end block, no card. Out of scope.
- **A season that completed before the merge** and is still on the Central (the coach has not
  started the next one) can have its card. Earlier seasons cannot.
- **A coach not on the ranking boards** (left the ranking, admin, no points yet): the card has no
  ranking line.
- **A username that contains a team nickname** (a player chose "eagles99"): it is shown as chosen.
  It is already public on the ranking, and the forbidden-names test does not check usernames.
- **A tie in the record**: shown, as the game always shows it (12-4-1).
- **The longest city** ("Orange County", "San Francisco") fits on one line in both sizes.
- **The same card opened twice by the same visitor**: two `card_link_opened` events; charts count
  unique people.
- **The card's own coach opens their link**: `card_link_opened` with `is_owner: true`; charts of
  visitors exclude it.
- **An id that is malformed or never existed**: 404, like a deleted card. Nothing tells a deleted id
  from an unknown one.
- **An admin's career restart** (`deleteCareers`): every card of that user's careers is deleted
  with them, so their links answer 404.
- **Creation over the limit** (an 11th creation in 24 hours): refused with "Too many cards today.
  Try again tomorrow."; nothing is stored or sent.
- **A double click on "Create card"**: one card. The unique card per career season holds even with
  two requests at once.
- **The PostHog key is missing** (local stack, tests): the card works and nothing is sent.

## Requirements _(mandatory)_

### Functional Requirements

**The card and its creation**

- **FR-001**: The season-end block on the Central (`SeasonCompleteView`, shown while the coach's
  season is complete) MUST offer the coach's card for that career season. Where the card section
  sits in the block follows the artboards.
- **FR-002**: A card MUST be created only by the coach's own action ("Create card"), through a
  Server Action that checks the session's player owns the career and that its current season is
  `completed`.
- **FR-003**: Before creation, the block MUST say, in one line, that the card shows the coach's
  username and is public to anyone with its link.
- **FR-004**: When the career season has no card, the block MUST show "Create card". When it has
  one, it MUST show the square card with "Download" (square and stories), "Copy link" and "Delete
  card".
- **FR-005**: A career season MUST have at most one live card. Creating one when it exists MUST
  answer the existing card, even for two requests at once.
- **FR-006**: An account MUST NOT create more than 10 cards in a rolling 24 hours. The count MUST
  survive deletions and hold no card content. Over the limit, the action refuses with a message and
  stores and sends nothing.
- **FR-007**: A card MUST get a random id of at least 128 bits, URL-safe, never derived from the
  account, the career or the season.
- **FR-008**: The card MUST store, frozen at creation: the coach's username, the season's year, the
  regular-season record (wins, losses, ties), the points for and against, the playoff finish
  (`champion`, `super_bowl`, `conference`, `divisional`, `wild_card` or `missed`), the team's
  city-only name (FR-009) and the coach's career-board position, or none when the coach is on no
  board. It MUST store no email, no team nickname, logo or color and no player.
- **FR-009**: The team MUST be shown by spec 057's city-only name for its team id: the second New
  York team is "New Jersey" and the second Los Angeles team is "Orange County". The table MUST have
  one source that both the demo league and the card read; it moves out of
  `packages/tools/src/db/demoLeague/demoTeams.ts` to a place the site can import, and the demo's
  tests keep passing.
- **FR-010**: The result MUST read, in Portuguese: `champion` "Campeão", `super_bowl`
  "Vice-campeão", `conference` "Eliminado na final da conferência", `divisional` "Eliminado nas
  semifinais da conferência", `wild_card` "Eliminado na primeira rodada dos playoffs", `missed`
  "Fora dos playoffs".

**The image**

- **FR-011**: The card MUST be drawn with `next/og`'s `ImageResponse` in two sizes: square
  1080×1080 and stories 1080×1920, as PNG. No new dependency. The brand fonts (Oswald, Barlow) are
  bundled as files, since `next/og` cannot read `next/font`.
- **FR-012**: The card MUST show, in Portuguese: the Redzone Boss wordmark, "Temporada <year>", the
  username, the city, the result, the record as W-L-T ("Campanha 12-4-1"), the points ("410 pontos
  a favor, 320 contra"), the ranking line ("12º no ranking de técnicos") when there is a position,
  and the fixed footer "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times" with
  the site's address. Its look is the brand's palette on a plain or geometric background.
- **FR-013**: Every text on the card MUST be at least 36 px tall at 1080 px wide, so it reads at
  12 px or more on a 360 px screen.

**The link and the public page**

- **FR-014**: The card's shared link MUST be `<site>/card/<id>?utm_source=card&utm_medium=share&utm_campaign=season-<year>`.
- **FR-015**: The card page MUST mount `AccountOriginCapture`, so the first visit's origin is kept
  exactly as on the site and the ranking. While `ACCOUNT_ORIGIN_ENABLED` is false, nothing is kept
  on the account, and this issue does not turn it on. PostHog's own first-visit properties still
  record `card`.
- **FR-016**: The card page MUST be public (outside `/play`, open while the game is closed), MUST
  answer 404 for an unknown or deleted id, MUST carry `robots: noindex` and MUST NOT be in the
  sitemap.
- **FR-017**: The page MUST show the square card, one line ("<username> fechou a temporada <year>:
  <result>, <record>"), a "Jogar" button and the fixed footer with a link to the privacy policy. It
  MUST show no email, no account id and no personal data but the username.
- **FR-018**: For its signed-in owner only, the page MUST also show "Baixar" (quadrado, stories),
  "Copiar link" and "Apagar card".
- **FR-019**: "Jogar" MUST lead to `/play` when the game is open and to the site's home when it is
  closed (`isGameOpen`), keeping the link's three UTM values in the address.
- **FR-020**: The page MUST carry Open Graph and Twitter tags: title "<username> · Temporada <year>
  · Redzone Boss", a description with the result and the record, the square image (1080×1080) as
  `og:image`, `og:url` the card's address without UTM values, and `twitter:card`
  `summary_large_image`. The images MAY be cached; a deleted card's image MUST stop being served
  within 10 minutes, and its page at once.

**Deletion**

- **FR-021**: The owner MUST be able to delete a card from the season-end block or the card's page,
  after a confirmation. The Server Action MUST refuse anyone but the owner.
- **FR-022**: Deleting MUST remove the card's row. From then its page and both images answer 404,
  and its id is never reused.
- **FR-023**: `deleteCareers` MUST delete the cards of the careers it deletes.

**Tests**

- **FR-024**: A forbidden-names test MUST build the card's text for each of the 32 teams and each of
  the six finishes, with and without a ranking position, and fail when any forbidden name appears
  as a whole word, ignoring case, outside the fixed footer. The list MUST hold the 32 real
  nicknames and abbreviations (from the same source as spec 057's real-mark lists), "NFL", "AFC",
  "NFC" and "Super Bowl". The footer MUST be asserted word for word.
- **FR-025**: A test MUST fail when the card's code imports `TeamMark`, a team logo, `teamFullName`,
  or reads a team's `name`, `logoUrl`, `primaryColor` or `secondaryColor`.
- **FR-026**: An image endpoint test MUST check, for both sizes: status 200, `content-type`
  `image/png`, the width and height read from the PNG, and a byte size under a ceiling the plan sets
  (proposed 1 MB). It MUST check 404 for an unknown id, a deleted id and an unknown size.
- **FR-027**: A deletion test MUST create a card, delete it, and check the row is gone and the page
  and both images answer 404; and that another account's delete is refused.
- **FR-028**: Server tests MUST cover creation (the frozen fields, one per career season, the
  limit, the refusal for a season not complete) and the events; a page test MUST cover the Open
  Graph tags, `noindex`, the absence of email and account id, the owner's controls and where
  "Jogar" leads.

### Key Entities

- **Season card**: one career season's shareable card. A random public id, the owning account,
  career and season, and the frozen facts (username, year, record, points, finish, city, ranking
  position or none). Created by the coach, hard-deleted by the coach or with the career. A new
  table, through a new migration; safe for the previous release (a new table only).
- **Card creation count**: how many cards an account created in the last 24 hours. Holds no card
  content and survives deletions.
- **City-only team names**: spec 057's table of the 32 team ids to a city or region and a city
  abbreviation, read by the demo league and the card.
- **Forbidden names**: the 32 real nicknames and abbreviations, "NFL", "AFC", "NFC" and "Super
  Bowl".

## Measurement _(mandatory)_

- **Events**, each one entry in `eventProperties.ts` and `eventCatalog.ts`:
  - `card_generated` (server, the create action): `card_id`, `year`, `finish`, `ranked` (boolean).
  - `card_shared` (browser, only the browser sees the click): `card_id`, `method` (`download` or
    `copy_link`), `format` (`square`, `story` or `null` for a link), `place` (`central` or
    `card_page`).
  - `card_link_opened` (browser, the public page): `card_id`, `is_owner`, `signed_in`. It is sent
    by the browser, not the server, because the visitor is anonymous: only the browser holds
    PostHog's anonymous id that later merges with the account, which the funnel to
    `account_created` needs. A blocked browser drops it; the chart reads it as a lower bound.
  - `card_deleted` (server, the delete action): `card_id`, `place` (`central` or `card_page`).
    Added beyond the issue (Clarifications).
  - No event carries the username, an email or a name.
- **Features**: none in `featureCatalog.ts`; the four events count the feature.
- **Dashboards**: on the acquisition dashboard (`lib/analytics/dashboards/acquisitionDashboard.ts`):
  - "Cards da temporada": cards created, shared and deleted, and links opened by visitors
    (`is_owner` false), per day.
  - "Cards compartilhados por método": `card_shared` by `method`.
  - "Do card à conta": funnel from `card_link_opened` (`is_owner` false) to `account_created`,
    within 7 days.
  - The retention funnel dashboard of RED-130 already splits by first-visit source, where `card`
    appears with no change.
- **Reading the effect**: the share rate (shared over created) tells whether coaches want to show
  the card; the funnel tells whether links bring accounts.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the merge changes the
  analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A coach goes from a completed season to a copied link in 2 clicks ("Create card",
  "Copy link").
- **SC-002**: The forbidden-names test finds 0 forbidden names across 32 teams × 6 finishes × with
  and without a ranking line.
- **SC-003**: The image endpoint answers 200 `image/png` at exactly 1080×1080 and 1080×1920, under
  the byte ceiling; a deleted card's page and images answer 404 in the tests.
- **SC-004**: The public page holds 0 emails, 0 account ids and 0 personal data but the username.
- **SC-005**: On a 360 px screen, the smallest text of the card is at least 12 px.
- **SC-006**: `catalogCoverage.test.ts` passes, and after `/sync-dashboards` the card charts answer
  in Redzone's PostHog.
- **SC-007**: Within a month of the merge, the owner can read how many cards were created and
  shared and how many accounts came from a card's link.

## Assumptions

- **Player notes**: players see a new card at the season's end. The "What's new" note comes from
  this spec.
- **Home highlight**: proposed in the header, in Portuguese; the owner confirms or removes it.
- **The neutral look is the founder's decision**, with the residual risk on the founder. A real
  city still ties the card to a real franchise, which is why the footer is fixed. This is not a
  legal review.
- **The account origin stays off.** RED-130 shipped it behind `ACCOUNT_ORIGIN_ENABLED = false`
  until the founder's privacy text. This issue mounts the capture on the card page and changes
  neither the switch nor the policy. Until the switch is on, a signup from a card is attributed only
  by PostHog's first-visit source, not on the account.
- **RED-127** has not started. This issue reuses RED-130's capture and adds no second one.
- **The privacy policy** already lists the username as public on the ranking. Whether it should
  mention the share cards is the founder's call, flagged here; the card's page links to the policy.
- **The ranking position is a snapshot.** It is the career board at the moment of creation and
  does not update.
- **No list of the coach's cards** in the profile. A coach who lost a card's link, after the next
  season started, cannot reach it to delete it. Flagged for the owner.
- **No native share sheet** (Web Share API). Download and copy only, as the issue asks.
- **The CDN** (Vercel) may hold an image after a deletion; the plan picks between a purge on
  deletion and a short cache, within FR-020's 10 minutes.
- **Rendering in tests**: `next/og` uses satori and resvg. The plan confirms they run under Vitest,
  or the image test calls the route through Next's request handling.
