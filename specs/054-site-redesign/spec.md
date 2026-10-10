# Feature Specification: The Site's New Design

**Linear**: RED-54 (https://linear.app/redzonegame/issue/RED-54/novo-design-do-site-redzonebosscom)

**Feature Branch**: `lpansarini/red-54-novo-design-do-site-redzonebosscom`

**Created**: 2026-10-10

**Status**: Draft

**Input**: User description: "Linear RED-54, Novo design do site (redzoneboss.com), started with
/start-issue on 2026-10-10. The design is the Claude Design file `Redzone Boss Site.dc.html`. The
user accepted the issue's proposed answers to questions 1, 2, 3 and 6; questions 4 and 5 stay open
until the user confirms the copy."

## Original Issue

**RED-54: Novo design do site (redzoneboss.com)**

Team RedzoneGame · no project · no milestone · label Improvement · related to RED-43 and RED-46 ·
attachment "Claude Design: Redzone Boss Site"
(https://claude.ai/design/p/945bf76b-ae80-49a4-b4bf-d69c2558c777?file=Redzone+Boss+Site.dc.html)

> ## Contexto
>
> O design novo do site está no Claude Design, arquivo `Redzone Boss Site.dc.html` do projeto
> "Endzone Simulator Career Mode" (link anexado). A página de hoje
> (`packages/website/app/(site)/page.tsx`) tem header, hero com cadastro, prévia, a visão, 3
> recursos e rodapé, com Geist e tema claro/escuro. Desde a RED-46 o site e o jogo são um app só, e
> o header e o hero do site têm o botão do jogo ("Jogar"/"Continuar"), escondido enquanto a flag
> `game` estiver desligada.
>
> ## Escopo (o que o design mostra)
>
> - **Logo**: wordmark condensado. "REDZONE" vai em branco e "BOSS" num bloco vermelho com uma
>   faixa âmbar embaixo. Substitui a logo atual do site.
> - **Visual**: tema escuro (quase preto, vermelho e âmbar), com Oswald nos títulos e Barlow no
>   texto, as mesmas fontes do jogo.
> - **Header**: logo; navegação Prévia, Recursos e FAQ (âncoras); seletor PT/EN; botão "Receber
>   novidades".
> - **Topo**:
>   - eyebrow, título em duas linhas ("Chame as jogadas." / "Comande a franquia.") e texto de
>     abertura;
>   - botões "Entrar na lista" e "Ver o jogo";
>   - card "Fique por dentro" com nome e email. O formulário valida o email e mostra "Você está no
>     elenco" depois do cadastro. Ele continua gravando em `newsletter_signups`.
> - **Seções**: Prévia do jogo ("Seu QG de franquia", com a tela da Central e a nota de que está
>   em desenvolvimento), A visão, 4 recursos principais, FAQ em acordeão, "Feito com a comunidade"
>   (email e Instagram) e rodapé.
> - **Textos**: em português e inglês, os do design.
>
> ## Perguntas em aberto (resposta proposta entre parênteses)
>
> 1. **Botão do jogo**: o design não tem o "Jogar"/"Continuar" da RED-46. Onde ele fica? (Com a
>    flag ligada, no lugar de "Ver o jogo" no topo e ao lado de "Receber novidades" no header. Com
>    a flag desligada, o design como está.)
> 2. **Tema**: o design só desenha o escuro, e o site tem hoje o seletor claro/escuro. O site passa
>    a ser só escuro? (Sim, e o seletor sai do site.)
> 3. **Idioma**: o design abre em português, com PT/EN no header. Hoje o idioma vem do navegador.
>    (O navegador decide o idioma inicial e o seletor troca e guarda a escolha.)
> 4. **FAQ**: as respostas foram escritas pelo Claude Design (data de lançamento, plataformas,
>    preço, times reais). Confirmar cada uma antes de publicar.
> 5. **Recursos**: o texto cita contratos, free agency, trocas e draft, que o jogo ainda não tem.
>    Manter como promessa ou ajustar?
> 6. **Prévia**: qual imagem entra? (Um print da Central atual do jogo, como no design.)
>
> ## Pronto quando
>
> - O site segue o design em 1440 e 400 px, sem rolagem lateral, nos dois idiomas.
> - Cada diferença em relação ao design está listada e justificada na spec.
> - O cadastro grava em `newsletter_signups` e mostra a confirmação. Um email repetido continua
>   recebendo o aviso de hoje.
> - O botão do jogo segue a flag `game` como na RED-46.
> - Testes, typecheck, lint e build passam.
>
> ## Relacionadas
>
> - RED-43 (header do jogo): o design também troca a logo no header do jogo, e o nome do app ainda
>   está para decidir.
> - RED-46 (botão do jogo e flag).

## Clarifications

### Session 2026-10-10

Decided by the user when the issue was started ("Pode continuar" to the proposed answers):

- Q: Where does the game button go, since the design has none? → A: while the game is open, it
  takes the place of "Ver o jogo" in the top section and sits beside "Receber novidades" in the
  header; while the game is closed, the page is the design as it is.
- Q: Dark only? → A: yes. The site shows only the dark theme, and the theme switcher leaves the
  site.
- Q: Which language opens? → A: the browser's language decides the first one, as today; the PT/EN
  switch changes it and the choice is remembered.
- Q: Which image in the preview? → A: a screenshot of the game's current Central, as in the design.

Decided by the user later the same day, before the pull request:

- Q: Is each FAQ answer right (release date, platforms, price, real teams and players)? → A: yes,
  publish the five answers as designed.
- Q: The features text names contracts, free agency, trades and the draft, which the game does not
  have yet. Keep it as a promise, or change it? → A: say only what the game already has. Feature
  02 becomes "Elenco completo com salários, contratos e teto salarial, e o depth chart de cada
  posição." / "A full roster with salaries, contracts and the salary cap, and a depth chart for
  every position."; feature 03 becomes "Temporadas de 18 semanas, classificação por divisão, a
  corrida pelos playoffs e a pressão de cada semana." / "18-week seasons, division standings, the
  playoff race and the pressure of every week." Features 01 and 04 stay as designed.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A visitor understands the game at a glance (Priority: P1)

A visitor opens redzoneboss.com and sees the new page: the new logo, the dark red-and-amber look,
the headline "Chame as jogadas. Comande a franquia.", and below it the game preview, the vision,
the four main features, the FAQ and the community section. The page works the same on a phone and
on a desktop.

**Why this priority**: the page is the project's front door; it is what the issue changes.

**Independent Test**: open `/` at 1440 px and at 400 px wide, in Portuguese and in English, and
compare it with the design side by side.

**Acceptance Scenarios**:

1. **Given** a desktop visitor, **When** they open `/`, **Then** they see the sections in the
   design's order (header, top with the signup card, preview, vision, features, FAQ, community,
   footer) with the design's logo, colors, fonts and spacing.
2. **Given** a phone 400 px wide, **When** they open `/`, **Then** everything fits the width
   without scrolling sideways, and the layout follows the design's narrow version.
3. **Given** the header, **When** the visitor picks Prévia, Recursos or FAQ, **Then** the page
   moves to that section.
4. **Given** the FAQ, **When** the visitor opens a question, **Then** its answer shows, and opening
   it again hides it, with the mouse or the keyboard.

---

### User Story 2 - A visitor signs up for news (Priority: P1)

A visitor who wants to follow the project fills in name and email in the "Fique por dentro" card,
from the top of the page or after "Receber novidades" or "Entrar na lista" take them there. They
see that they are on the list.

**Why this priority**: the list is the only thing the site collects before the game opens.

**Independent Test**: sign up a new email, see the confirmation and find the row in the list; sign
up the same email again and see the same confirmation, with no second row.

**Acceptance Scenarios**:

1. **Given** the card, **When** the visitor sends a valid name and email, **Then** the card shows
   the confirmation ("Você está no elenco" / its English text) and the address is in the list.
2. **Given** an invalid email or name, **When** they send it, **Then** the card says what is wrong,
   in the page's language, and nothing is saved.
3. **Given** an email already on the list, **When** it is sent again, **Then** the visitor sees
   the same confirmation, as today (the page never tells whether an address was already there),
   and no second row is saved.
4. **Given** "Receber novidades" in the header or "Entrar na lista" in the top section, **When**
   the visitor picks it, **Then** the page shows the card, ready to type the name.

---

### User Story 3 - A visitor reads the site in their language (Priority: P2)

A visitor whose browser is in Portuguese gets the page in Portuguese; anyone else gets English. The
PT/EN switch in the header changes every text on the page, and the next visit opens in the language
they picked.

**Why this priority**: the audience is Brazilian and international; the switch is in the design.

**Independent Test**: open `/` with a Portuguese and with an English browser; switch languages and
reload.

**Acceptance Scenarios**:

1. **Given** a browser in Portuguese and no earlier choice, **When** the visitor opens `/`, **Then**
   the page is in Portuguese with PT marked.
2. **Given** any other browser language and no earlier choice, **When** they open `/`, **Then** the
   page is in English with EN marked.
3. **Given** the page in one language, **When** the visitor picks the other, **Then** every visible
   text, the form's messages and the page title change to it, and after a reload the page stays in
   the language they picked.

---

### User Story 4 - The game button follows the release flag (Priority: P2)

While the game is closed, the page is exactly the design. Once the game opens, a player sees the
game button in the header, beside "Receber novidades", and in the top section, where "Ver o jogo"
was: "Jogar"/"Play" without a session, "Continuar"/"Continue" with one.

**Why this priority**: the game is closed today, so the button matters only at release; it must not
be lost in the redesign.

**Independent Test**: with the `game` flag off, see no game button and the design's "Ver o jogo";
turn it on and see both buttons with the right label, signed out and signed in.

**Acceptance Scenarios**:

1. **Given** the game closed, **When** anyone opens `/`, **Then** there is no game button, and
   "Ver o jogo" leads to the preview section.
2. **Given** the game open and no session, **When** a visitor opens `/`, **Then** the header and
   the top section show "Jogar" ("Play" in English), leading to `/jogar`, and "Ver o jogo" is gone.
3. **Given** the game open and a session, **When** a player opens `/`, **Then** both buttons say
   "Continuar" ("Continue").

---

### Edge Cases

- A visitor whose saved theme is light opens the site: the site is dark; the game keeps its own
  theme preference.
- A browser language other than Portuguese or English: English, as today.
- The language switch on a phone: it stays reachable at 400 px.
- The header at 400 px: if the design's narrow header has no room for the navigation links, they
  follow the design's narrow version; whatever differs from the design is listed with its reason.
- The signup request fails (network, server, too many attempts): the card shows an error in the
  page's language and keeps what was typed.
- The bot trap field is filled: the visitor sees success and nothing is saved, as today.
- The flag cannot be read: no game button, as in RED-46.
- The preview image fails to load: its alternative text describes it, and the section keeps its
  size.
- JavaScript is off: as on today's site, the page's content arrives after a loading placeholder
  and needs JavaScript to replace it. The anchors, the FAQ and the language switch need no script
  of their own.

## Requirements _(mandatory)_

### Functional Requirements

**The page**

- **FR-001**: The site's home page MUST follow the design (`Redzone Boss Site.dc.html`): its logo,
  dark palette, typefaces, layout, spacing, buttons and icons, at 1440 px and at 400 px wide.
- **FR-002**: The page MUST have the design's sections in the design's order: header, top section
  with the signup card, game preview, the vision, four main features, FAQ, community, footer.
- **FR-003**: Every difference between the build and the design MUST be listed in this feature's
  documents with its reason; an unlisted difference is a defect.
- **FR-004**: No width from 320 px to 1440 px may make the page scroll sideways.

**Navigation**

- **FR-005**: The header's Prévia, Recursos and FAQ MUST take the visitor to those sections;
  "Receber novidades" and "Entrar na lista" MUST take them to the signup card, ready to type.
- **FR-006**: While the game is closed, "Ver o jogo" MUST take the visitor to the preview section.
- **FR-007**: Each FAQ question MUST open and close its answer, with the mouse and with the
  keyboard.

**Signup**

- **FR-008**: The card MUST take a name and an email and keep today's rules: the same name and
  email checks, the bot trap, the limit on attempts, and the list it saves to.
- **FR-009**: A saved signup MUST turn the card into the design's confirmation. An email already on
  the list MUST get the same confirmation, as today, and add no row. Any error MUST show in the
  card, in the page's language, keeping what was typed.

**Language**

- **FR-010**: Without an earlier choice, the page MUST open in Portuguese when the browser asks for
  Portuguese, and in English otherwise.
- **FR-011**: The PT/EN switch MUST change every visible text, the form's messages and the page
  title and description, and the choice MUST be kept for the visitor's next visits.

**Theme**

- **FR-012**: The site MUST show only the dark theme, whatever theme the visitor saved, and MUST NOT
  offer a theme switcher. The game's theme preference MUST stay as it is.

**Game button**

- **FR-013**: While the game is open (RED-46's flag), the header MUST show the game button beside
  "Receber novidades", and the top section MUST show it in place of "Ver o jogo", labelled as in
  RED-46: "Jogar"/"Play" without a session, "Continuar"/"Continue" with one, leading to `/jogar`.
  While the game is closed, or the flag cannot be read, neither shows.

**Content**

- **FR-014**: The texts MUST be the design's, in Portuguese and English. The FAQ answers and the
  features text MUST be confirmed by the user before the pull request (Clarifications).
- **FR-015**: The preview MUST show a screenshot of the game's current Central, with the design's
  note that the screen is in development, and an alternative text.
- **FR-016**: The community section MUST link the project's email and Instagram, as today.

**What stays**

- **FR-017**: The page MUST keep what the current site does beyond its looks: search and social
  metadata, structured data, analytics (page views, signups, link clicks) and its indexing rules.
- **FR-018**: The game under `/jogar` MUST look and behave as before; the site's new look MUST NOT
  reach it. The game's own header and logo are RED-43.
- **FR-019**: Keyboard users MUST reach every link, button and field in order, with a visible focus.
- **FR-020**: Install, build, tests, type check, lint and format check MUST pass, with no test
  assertion loosened and no lint exemption added.

### Key Entities

- **Newsletter signup**: name, email and when it was made, saved in the existing list. Unchanged.
- **Language choice**: the visitor's PT/EN pick, kept in their browser for later visits.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Side by side with the design at 1440 px and 400 px, in both languages, every
  difference is listed with a reason; none is found unlisted.
- **SC-002**: At every width from 320 px to 1440 px, the page scrolls only vertically.
- **SC-003**: A visitor signs up in under a minute; every valid signup shows the confirmation and is
  in the list; a repeated email shows the same confirmation and adds no row.
- **SC-004**: After switching language, 100% of the visible text is in the chosen language, and it
  is still that language after a reload.
- **SC-005**: With the game closed, no game button appears; with it open, both buttons appear with
  the right label for a visitor with and without a session.
- **SC-006**: The page appears as fast as today's on a phone: its main content shows within 2.5
  seconds on a typical mobile connection.
- **SC-007**: Every game screen under `/jogar` looks as it did before the change.

## Assumptions

- The design file as of 2026-10-10 is the source; its text is final except the FAQ answers and the
  features text (Clarifications).
- "Receber novidades" and "Entrar na lista" both lead to the same signup card; the design shows no
  other form.
- The signup service and its list do not change; the design's note that its form is not wired to an
  email service is about the mockup only.
- The page title and description follow the design's headline in each language; until the user says
  otherwise they keep today's meaning.
- The preview screenshot is taken from the local game with test data, without personal data.
- Out of scope: the game's header and logo (RED-43), the app's name, sending emails to the list,
  and any page other than `/`.
