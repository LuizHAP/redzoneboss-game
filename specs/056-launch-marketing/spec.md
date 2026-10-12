# Feature Specification: Launch Marketing, Partner Program and Privacy Policy

**Linear**: RED-56 (https://linear.app/redzonegame/issue/RED-56/divulgacao-posts-no-x-parcerias-com-paginas-de-nfl-e-canal-de)

**Feature Branch**: `lpansarini/red-56-divulgacao-posts-no-x-parcerias-com-paginas-de-nfl-e-canal`

**Created**: 2026-10-12

**Status**: Draft

**Input**: User description: "Linear RED-56, started with /start-issue on 2026-10-12, right after
RED-57 merged. The user asked for the whole process without questions: 'feito, segue com o
proximo, inclusive pode o processo completo sem perguntar nada, acho que talvez vc fara no proximo
que é do marketing, pode seguir inclusive'."

## Original Issue

**RED-56: Divulgação: posts no X, parcerias com páginas de NFL e canal de comunidade**

Team RedzoneGame · no project · no milestone · label Feature · priority High (raised from Medium on
2026-10-11) · blocked by RED-57 (merged 2026-10-12) · related to RED-55 and RED-58.

> ## Contexto
>
> Depois do SEO (RED-55), o site precisa trazer jogadores. Pedido de 2026-10-10:
>
> - posts promocionais no X (Twitter);
> - uma proposta para páginas e perfis de NFL divulgarem o jogo em troca de algo;
> - um começo com early access pago (ideia: R$ 9,90), grátis pelo menos até o jogo 1, depois R$ 9,90
>   por mês;
> - um lugar para os interessados: a newsletter do site e/ou um grupo ou canal no WhatsApp. Existe
>   um número próprio que pode virar WhatsApp Business.
>
> ## Escopo
>
> 1. Research (em andamento): X para jogos indie de gestão esportiva, páginas de NFL no Brasil e o
>    que oferecer a elas, preço e early access, WhatsApp (canal, comunidade, grupo, Business) contra
>    newsletter, riscos de marca (NFL, times e jogadores reais) e LGPD.
> 2. Plano de divulgação com funil: X e parceiros → site (newsletter) e canal → early access.
> 3. Rascunhos de posts para o X e um modelo de proposta para parceiros.
>
> ## Pronto quando
>
> - O research está anexado a esta issue, com uma recomendação para cada ponto.
> - Os rascunhos de posts e a proposta para parceiros estão prontos para revisão.
> - As decisões de preço e de canal estão registradas, ou listadas como perguntas.

**Comment, 2026-10-10** (the research, attached as `red-56-research.md`):

> Research anexado (`red-56-research.md`, com fontes). Resumo:
>
> - **Marca da NFL bloqueia a divulgação.** A prévia do site mostra Packers, Lambeau Field, NFC
>   North e cores de times reais. O banco do jogo usa os 32 times, estádios e cores oficiais, e o
>   gerador às vezes produz nome real de jogador ("Patrick Mahomes", "Vita Vea"). A proposta é gravar
>   todo o material de marketing de uma liga de demonstração com nomes fictícios e trocar a imagem
>   da prévia antes de puxar tráfego.
> - **X:** clipe curto, diário de dev e conversa no dia de jogo. O link vai na resposta, na bio e no
>   post fixado. Os mesmos clipes vão para Reels, Shorts e TikTok (no Brasil, o X alcança 17,1 mi e
>   o Instagram 147 mi). X Premium durante o lançamento.
> - **Parceiros:** fan pages, podcasts independentes e fantasy. Oferta: acesso, vagas no teste
>   fechado, 30% de comissão e um time fictício com o nome deles. Rótulo de parceria paga ou #publi
>   (guia do CONAR de 2026). Sem sorteio, que exige autorização da SPA/MF.
> - **Preço (opção B):**
>   - teste fechado grátis;
>   - Pacote Fundador de R$ 49,90, limitado, com early access e 12 meses depois do lançamento;
>   - no lançamento, grátis até a semana 6, depois R$ 9,90/mês ou R$ 69,90/ano;
>   - Pix para pagamento único, via Mercado Pago ou Pagar.me.
> - **Comunidade:**
>   - email como lista oficial, com um serviço de envio;
>   - Canal do WhatsApp para avisos, num número dedicado de WhatsApp Business;
>   - Discord para os testers.
> - **Antes da semana 1:**
>   - política de privacidade (LGPD) com link no formulário;
>   - gravar a origem (UTM) no cadastro, que hoje salva sempre `website`.
>
> Decisões pendentes estão em "Perguntas para o dono", no fim do documento. A principal é a liga
> fictícia.

**Comment, 2026-10-11** (scope widened):

> Escopo ampliado em 2026-10-11, a pedido. Prioridade subiu para High.
>
> - Estrutura para parceiros: um link próprio por parceiro (ex.: `redzoneboss.com/?ref=nome`), com
>   a origem gravada no cadastro (hoje grava sempre `website`); uma página `/parceiros` com a
>   proposta e um formulário para se candidatar; e um kit de mídia (logo, imagem de
>   compartilhamento, prints sem marcas da NFL, textos prontos).
> - Uma página de apoiadores no site, para reconhecer quem trouxer pessoas. O que mais os parceiros
>   ganham ainda está em aberto.
> - Apoio à divulgação em si: plano e calendário de posts no X, rascunhos de posts e modelos de
>   abordagem para parceiros.
> - Nada vai a público antes da RED-57 (liga fictícia): o bloqueio continua.
> - Fora por enquanto: um painel com os números de cada parceiro.

The research itself (52 KB, sources linked) is kept with this spec as
[research-2026-10-10.md](research-2026-10-10.md).

## Clarifications

### Session 2026-10-12 (decisions by default)

The user asked for the full process without questions. Each open point below was settled with a
default and a one-line reason; the owner can overturn any of them in review.

- **What changed since the research**: RED-57 is merged. The site's preview is a sharp HQ capture
  of a demo league (`hqPreview.webp`), free of real marks. The game itself keeps the real league
  (user decision 2026-10-11), with real logos coming in RED-59 and real 2026 rosters with real OVR
  in RED-60. The game's interface is in English; the site is in Portuguese.
- Q: Does a price appear on the site? → A: **No.** Pricing is a business decision the research left
  open; Option B stays the recommendation, and the choices are listed under "Perguntas para o
  dono". Showing a price that may change would cost trust.
- Q: What does a partner get? → A: early access for the partner, closed-test slots for their
  audience through their own link, credit on the supporters page, and a ready media kit. A
  commission is "a definir com o preço", because there is nothing to sell yet. The research's
  "fictional team with the partner's name" is dropped: the game keeps the real league.
- Q: What is a partner link? → A: the site address with `?ref=<name>`, where the name has letters,
  digits and hyphens, up to 40 characters. Standard campaign parameters (`utm_source`,
  `utm_medium`, `utm_campaign`, `utm_content`) are accepted too. They are recorded with the
  sign-up; a sign-up without them is still recorded as `website`.
- Q: How do creators apply? → A: a form on `/partners` (name, email, profile link, platform,
  approximate audience, message, consent to be contacted), stored for the owner to review, with
  the same bot and rate protections as the sign-up.
- Q: Who appears on the supporters page? → A: the supporters the owner lists in the repository. It
  starts empty, with an invitation to `/partners`.
- Q: Is the privacy policy part of this issue? → A: **Yes.** The research lists it as a blocker
  before week 1, and this issue adds a second form that collects personal data. The controller is
  Redzone Boss and the contact is the project's address, `redzonebossgame@gmail.com`, already used
  by the site.
- Q: Which community channels does the site show? → A: the email list stays the official one. A
  WhatsApp Channel and a Discord server appear on the site only once the owner creates them and
  sets their links; until then nothing about them shows.
- Q: Where do the plan, the calendar and the drafts live? → A: in the repository, in Portuguese,
  under `docs/marketing/`, so they are reviewed in the pull request and kept with the project.
- Q: Who posts, creates accounts and pays for services? → A: the owner. The agent never posts,
  creates accounts, sends messages or touches payment providers. The plan lists these as the
  owner's tasks.

### Session 2026-10-12 (owner review of PR #23)

- Q: Which language do page addresses use? → A: **English, always**: `/partners`, `/supporters`
  and `/privacy`. The pages' text stays in Portuguese, like the rest of the site. No redirect from
  the Portuguese addresses: they were never published.
- Q: Which pages show the site header and footer? → A: **every site page**. The first version
  showed them on the home page only, against the site pages contract.
- Q: How does a visitor reach the project directly? → A: the FAQ ends with a contact question whose
  answer opens an email to the project's address in one click, and the footer has a "Contato" link
  that does the same.
- Q: Does the game's address follow the same rule? → A: **yes**, `/jogar` becomes `/play`, with no
  redirect: the game is closed in production, so `/jogar` answered 404 to everyone. The real
  project's sign-in redirect list needs `https://redzoneboss.com/play/**` before the game opens
  (the owner's part).
- Q: Does a bot add partner prospects to a pipeline, kept in an admin area of the owner's account?
  → A: a later spec, not this issue.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A partner's link brings sign-ups that count for the partner (Priority: P1)

A fan page shares its own link to the site. A follower opens it, reads the page and joins the list.
The owner can later count how many sign-ups each partner brought, and the same works for the
owner's own posts and bio links.

**Why this priority**: the whole plan measures channels and partners by sign-ups. Without the
origin, no partner can be credited or renewed, and the first posts would teach nothing.

**Independent Test**: open the site with `?ref=quarta-pra-uma`, sign up, and check that the sign-up
is recorded with that origin; sign up again from a plain address and check it is recorded as
`website`.

**Acceptance Scenarios**:

1. **Given** a visitor opens the site through `?ref=quarta-pra-uma`, **When** they sign up,
   **Then** the sign-up is recorded with origin `quarta-pra-uma`.
2. **Given** a visitor opens the site through a link with `utm_source=x&utm_medium=social&utm_campaign=beta-2026`,
   **When** they sign up, **Then** the sign-up is recorded with origin `x` and with the medium and
   campaign.
3. **Given** a visitor lands through a partner link on `/partners`, **When** they go to the home page
   in the same visit and sign up there, **Then** the sign-up still carries the partner's origin.
4. **Given** a visitor opens the site with no campaign data, **When** they sign up, **Then** the
   sign-up is recorded with origin `website`, as today.
5. **Given** a link with a malformed `ref` (spaces, symbols, more than 40 characters), **When** the
   visitor signs up, **Then** the malformed value is ignored and the sign-up is still recorded.

---

### User Story 2 - A visitor knows what happens to their data (Priority: P1)

Before signing up or applying, a visitor can read who keeps their data, what is kept, why, for how
long, and how to have it removed.

**Why this priority**: the plan pulls traffic to forms that collect personal data. The research
names the missing policy as a blocker before week 1 (LGPD, art. 9).

**Independent Test**: from the home page's form, the partner form and the footer of every site
page, reach `/privacy` in one click and find each required topic.

**Acceptance Scenarios**:

1. **Given** the sign-up form, **When** a visitor reads its legal line, **Then** it links to the
   privacy policy.
2. **Given** the privacy policy, **When** a visitor reads it, **Then** it names the controller, the
   contact address, each data item the forms keep (name, email, language, IP address, browser
   description, origin and campaign, and the partner application's answers), the purposes, the
   legal basis, how long data is kept, the visitor's rights, and how to withdraw consent.
3. **Given** any site page, **When** a visitor looks at the footer, **Then** it links to the privacy
   policy.

---

### User Story 3 - A creator applies to be a partner (Priority: P2)

A podcast host or fan page owner hears about the program, opens `/partners`, reads what they get
and what is asked, downloads the media kit, and applies through a short form.

**Why this priority**: it is the issue's partner structure. It depends on User Story 1, because a
partner's value is measured through their link.

**Independent Test**: open `/partners`, check the proposal and the media kit downloads, submit the
form, and find the application stored for the owner.

**Acceptance Scenarios**:

1. **Given** `/partners`, **When** a creator reads it, **Then** they see who the program is for,
   what they get, what is asked in return, the rules (paid-partnership label or #publi, no
   giveaways, no marks of the real league), and how their own link works.
2. **Given** the media kit section, **When** a creator downloads its items, **Then** they get the
   wordmark (dark and light), the icon, the share image, the HQ print and ready texts, none showing
   a real league's mark.
3. **Given** the form filled correctly with consent checked, **When** the creator sends it, **Then**
   the application is stored and they see a confirmation.
4. **Given** the form with a missing or invalid field, or consent unchecked, **When** the creator
   sends it, **Then** nothing is stored and the field's problem is shown in Portuguese.
5. **Given** the same email applies twice, **When** the second application arrives, **Then** the
   creator sees the same confirmation and no duplicate is stored.

---

### User Story 4 - Supporters are recognized on the site (Priority: P3)

People who bring players are listed on a supporters page with their name and a link to their
profile.

**Why this priority**: it is a promised perk of the program, but at launch the list is empty.

**Independent Test**: open `/supporters` with no supporters and see the invitation to
`/partners`; add one supporter to the repository data and see them listed.

**Acceptance Scenarios**:

1. **Given** no supporters yet, **When** a visitor opens `/supporters`, **Then** the page explains
   the program and invites them to `/partners`.
2. **Given** supporters in the repository data, **When** a visitor opens `/supporters`, **Then**
   each one shows with their name, platform and a link to their profile.

---

### User Story 5 - The owner runs the launch with ready material (Priority: P2)

The owner opens the marketing folder and finds the launch plan with its funnel, a week-by-week
calendar, every X post ready to copy, the outreach messages, the partner proposal, their own
checklist of accounts and services, and the price and channel decisions to make.

**Why this priority**: it is the issue's original scope and its "done" line; the site work in the
other stories serves it.

**Independent Test**: read `docs/marketing/` and check each listed item exists, is in Portuguese,
fits the X character limit where it is a post, and names no real league's mark.

**Acceptance Scenarios**:

1. **Given** the marketing folder, **When** the owner opens it, **Then** they find the plan with the
   funnel, the six-week calendar from the week of 2026-10-19, how to measure each step with the new
   origin data, 10 X posts and a three-post thread, outreach messages, the partner proposal, the
   owner's checklist, and the price and channel decisions as recommendations and questions.
2. **Given** any post draft, **When** it is counted the way X counts, **Then** it fits in 280
   characters.
3. **Given** any draft, **When** it is reviewed, **Then** it names no real league, team, player or
   stadium, says nothing that implies a tie to the league, and does not claim the game's interface
   is in Portuguese.

---

### Edge Cases

- **A known email signs up through a partner link**: the site answers as it does today ("already
  signed up"), and the first recorded origin stays.
- **Both `ref` and UTM parameters**: `ref` names the origin; the UTM values are still recorded.
- **Several partner links in one visit**: the last one opened before the sign-up wins.
- **A partner link to a page other than the home**: the origin is kept for the rest of the visit.
- **Bots on the partner form**: a filled honeypot gets a fake success and nothing is stored; too many
  requests from one address are refused, as on the sign-up.
- **Very long answers**: each field has a length limit and is refused above it.
- **No supporters**: `/supporters` shows its invitation, never an empty list.
- **Channel links not set**: no WhatsApp or Discord mention appears anywhere on the site.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The site MUST read a partner name from `ref` in any site address. A valid name has only
  lowercase letters, digits and hyphens, from 2 to 40 characters, after lowercasing; anything else
  is ignored.
- **FR-002**: The site MUST read `utm_source`, `utm_medium`, `utm_campaign` and `utm_content` from
  any site address, each up to 100 characters.
- **FR-003**: The partner name and campaign values MUST be kept for the rest of the visit, the most
  recent ones winning, and sent with a sign-up.
- **FR-004**: A sign-up MUST record its origin: the partner name if present, else `utm_source`,
  else `website`. It MUST also record the medium, campaign and content when present.
- **FR-005**: The site MUST have a privacy policy page at `/privacy`, in Portuguese, covering the
  topics of User Story 2, scenario 2.
- **FR-006**: The sign-up form's legal line, the partner form and every site page's footer MUST link
  to the privacy policy.
- **FR-007**: The site MUST have a partner page at `/partners` with the proposal (who it is for,
  what the partner gets, what is asked, the rules, how the partner link works), the media kit and
  the application form.
- **FR-008**: The media kit MUST offer for download the wordmark in its dark and light versions, the
  icon, the share image, the HQ print, and ready texts (a one-line description, a short paragraph
  and a list of key facts), with no mark of the real league.
- **FR-009**: The partner form MUST ask for name, email, profile link, platform, approximate
  audience and an optional message, MUST require consent to be contacted about the program, MUST
  validate each field with Portuguese messages, and MUST store valid applications for the owner.
- **FR-010**: The partner form MUST refuse bots and floods the way the sign-up does, and MUST NOT
  store a second application for an email already applied.
- **FR-011**: The site MUST have a supporters page at `/supporters`, listing the supporters kept in
  the repository data (name, platform, profile link), with an invitation to `/partners` when the
  list is empty.
- **FR-012**: Every site page MUST show the site header and the footer. The footer MUST link to
  `/partners`, `/supporters` and `/privacy` and open an email to the project ("Contato"), and the
  sitemap MUST list the three pages.
- **FR-013**: The site MUST show a WhatsApp Channel or Discord link only when its address is
  configured; with no address, nothing about it shows.
- **FR-014**: No new page and no marketing document may name the NFL, AFC, NFC, the Super Bowl, a real
  team, player or stadium, show a real logo, or suggest a tie to the league.
- **FR-015**: No page may show a price.
- **FR-016**: The repository MUST hold, in Portuguese under `docs/marketing/`:
  - the plan with the funnel and a six-week calendar from the week of 2026-10-19;
  - how to measure each funnel step, using the recorded origin;
  - 10 X posts and a three-post thread, each fitting in 280 characters as X counts;
  - outreach messages for partners;
  - the partner proposal;
  - the owner's checklist (X account and Premium, email sending service, WhatsApp number and
    Channel, Discord, creating partner links);
  - the price and channel decisions, as recommendations and owner questions.

- **FR-017**: The home page's FAQ MUST end with a contact question whose answer links to an email
  to the project's address.
- **FR-018**: Every page address MUST be in English; the page text stays in Portuguese.

### Key Entities

- **Sign-up** (exists): name, email, language, IP address, browser description, created time and
  origin. Gains the campaign medium, campaign name and content.
- **Partner application** (new): name, email, profile link, platform, approximate audience, message,
  consent time, origin, IP address, browser description, created time. One per email.
- **Supporter** (repository data): name, platform and profile link, shown on `/supporters`.
- **Partner link**: a site address with `ref=<name>` and optional campaign values; not stored on its
  own, only through the sign-ups it brings.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of the sign-ups made through a partner link in tests are recorded with that
  partner's name, including after moving between site pages in the same visit.
- **SC-002**: The privacy policy is one click away from both forms and from the footer of every site
  page.
- **SC-003**: A creator can go from opening `/partners` to a confirmed application in under 3
  minutes.
- **SC-004**: A review of the new pages and the marketing documents finds 0 names of the real
  league, its teams, players or stadiums; the pages and the post drafts show 0 prices. (Amended on
  2026-10-12: the launch plan keeps the recommended prices as a decision to make, so it is not
  part of the price count.)
- **SC-005**: The owner can start week 1 with no writing left: 10 posts and a thread within the X
  limit, the outreach messages, the partner proposal, the calendar and the checklist exist.
- **SC-006**: Sign-ups made with no campaign data keep being recorded as `website`.

## Assumptions

- **Not legal advice.** The privacy policy and the partner rules follow the research's checklist
  (LGPD art. 7, 8, 9 and 18; CONAR's 2026 guide; Law 5.768/71 on giveaways). The owner reviews the
  wording; it is not legal advice.
- **Retention**: sign-ups are kept until the person asks for removal or the list ends; partner
  applications for 12 months after the last contact. The policy says so.
- **Owner's tasks**: creating the X account and Premium, the email sending service, the WhatsApp
  number and Channel, the Discord server, and every post or message are the owner's. The agent
  writes the material and builds the site, never acts on those accounts.
- **Review of applications**: the owner reads applications in the database tools; no email
  notification is sent.
- **Media prints**: the only print free of real marks is the HQ print from RED-57. More prints need
  the demo league on more screens, which RED-57 left out.
- **Partner perks beyond the list** (a commission, paid posts, in-game credit) wait for the price
  and for RED-60; the proposal says so.
- **Out of scope**: a partner dashboard, payments and checkout, sending emails, automating posts.

## Perguntas para o dono

Registradas em vez de perguntadas, como pedido em 2026-10-12. A recomendação do research vem entre
parênteses.

1. **Preço:** segue a opção B (teste fechado grátis; Pacote Fundador de R$ 49,90 limitado, com early
   access e 12 meses após o lançamento; no lançamento, grátis até a semana 6, depois R$ 9,90/mês ou
   R$ 69,90/ano)? (Sim.)
2. **Data do early access:** o plano supõe a abertura do Pacote Fundador na semana de 23 a 29/nov.
   Ela se mantém? (Se não, as semanas 5 e 6 andam para a data real.)
3. **Paywall:** semana 6, semana 4 ou a temporada 1 inteira grátis? (Semana 6.)
4. **Fundador:** quantas unidades, e 12 ou 24 meses? (500 unidades, 12 meses, nunca "vitalício".)
5. **Comissão dos parceiros:** 30% sobre Fundador e anual, por 90 dias? (Sim, quando houver venda.)
6. **Formalização e pagamento:** já existe CNPJ (ME)? Qual provedor? (Mercado Pago ou Pagar.me,
   Pix para pagamento único e cartão para o mensal.)
7. **WhatsApp:** número dedicado para o projeto? (Sim, com um Canal para avisos.)
8. **Discord:** abrir só para os testers? (Sim.)
9. **Perfil no X:** conta do jogo, conta pessoal ou as duas? (As duas: a pessoal posta, a do jogo
   reposta.)
10. **Orçamento:** X Premium (cerca de R$ 42/mês) durante as 6 semanas? (Sim, e cancelar se o
    alcance não mudar.)
11. **Serviço de email:** Kit (grátis até 10 mil) ou Brevo? (Kit.)
12. **Horas por semana** para posts e respostas além do desenvolvimento? (O calendário supõe cerca de
    4 horas.)
