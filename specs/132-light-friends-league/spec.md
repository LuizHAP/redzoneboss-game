# Feature Specification: Light League, Friends Group by Code with a Group Ranking

**Linear**: RED-132 (https://linear.app/redzonegame/issue/RED-132/liga-leve-grupo-de-amigos-por-codigo-com-ranking-do-grupo)

**Feature Branch**: `lpansarini/red-132-liga-leve-grupo-de-amigos-por-codigo-com`

**Created**: 2026-11-29

**Status**: Draft (decisions confirmed by the owner on 2026-11-29)

**Input**: User description: "RED-132: Liga leve: grupo de amigos por código com ranking do grupo. Create a group (name, short invite code) and join with the code. Up to 20 people per group; one account in up to 3 groups. The group's ranking reuses the coach ranking points and boards (week, best season, career) filtered by the members. The owner removes members and rotates the code; leaving is free. The public name is the existing username, never the email. An invite link carries the code and the existing UTM capture. Tables with RLS and no public read; only members read the group ranking (access test). Events `group_created`, `group_joined`, `group_invite_opened`. A limit on code attempts. No change to the engine or the simulation."

## Original Issue

**RED-132: Liga leve: grupo de amigos por código com ranking do grupo**

Project: Modo Carreira · Labels: Feature · Priority: Medium · Milestone: none · Related: RED-19 (Ranking de técnicos), RED-20 (Liga com amigos) · no comments.

> ## Contexto
>
> A liga de amigos real ([RED-20](https://linear.app/redzonegame/issue/RED-20/liga-com-amigos)) é G+ (4 a 8 semanas): cada carreira tem o seu mundo (`career_id` em jogadores, temporadas, draft), então uma liga compartilhada exige uma camada nova acima das carreiras. Para validar se "jogar com amigos" gera indicação, propomos uma versão leve: cada pessoa continua no seu mundo, e um grupo compara resultados.
>
> ## Escopo
>
> - Criar um grupo (nome, código de convite curto) e entrar com o código. Até 20 pessoas por grupo; uma conta pode estar em 3 grupos.
> - Ranking do grupo: reaproveitar os pontos e a classificação de técnicos ([RED-19](https://linear.app/redzonegame/issue/RED-19/ranking-de-tecnicos)) filtrados pelos membros: semana, melhor temporada, carreira.
> - O dono do grupo pode remover membros e trocar o código. Sair do grupo é livre.
> - Nome público do membro: o nome de usuário já usado no ranking; nada de e-mail.
> - Convite por link com o código, com UTM de origem do grupo (reaproveitar a captura existente).
>
> ## Critérios de aceite
>
> - Duas contas no mesmo grupo veem o mesmo ranking, cada uma com a sua carreira.
> - Código errado ou grupo cheio mostram mensagem clara; remover alguém tira do ranking na hora.
> - Tabelas com RLS e sem leitura pública; só membros leem o ranking do grupo (teste de acesso).
> - Eventos: `group_created`, `group_joined`, `group_invite_opened`.
> - Sem mudança no motor nem na simulação.
>
> ## Esforço e riscos
>
> M (1 a 1,5 semana). Riscos: privacidade (nome de usuário visível ao grupo), abuso de códigos (limite de tentativas), grupos abandonados (regra de limpeza depois). Não valida o avanço sincronizado, só o interesse social; a liga real continua em [RED-20](https://linear.app/redzonegame/issue/RED-20/liga-com-amigos).
>
> ## Dependências
>
> Depende do ranking existente ([RED-19](https://linear.app/redzonegame/issue/RED-19/ranking-de-tecnicos), feito). Se a entrada do grupo ficar na Central, combinar com a [RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas) (em revisão) para não brigar pelo mesmo espaço; senão, uma aba "Grupos" própria. Decisão do fundador: confirmar que a liga leve vem antes da liga real.

## Clarifications

Three decisions are open. Each carries a proposed default. The owner confirms or changes them before
`/speckit-plan`. Nothing else in the issue is left open.

- Founder decision (RED-20): the light league comes before the real league. Confirmed by the owner on 2026-11-29.
- Entry point: a "Grupos" tab of the career bar at `/play/groups`, nothing added to the Central. Owner decision on 2026-11-29: the label stays Portuguese, as the group screens are; renaming it is one string.
- Cleanup of abandoned groups: a group with no member left is deleted at once, with its attempts and codes. A group that still has members is never deleted by this issue. Confirmed by the owner on 2026-11-29.

## Design source

This issue adds screens, and no artboard was given. They must be drawn on the Design canvas "Redzone
Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira", before
`/speckit-plan`, with real data from the local database and the game's tokens. I could not open the
canvas from here, so I do not know whether any of them already exists. The build follows the
artboards; until then the layout in this spec is a proposal.

Each board is drawn for desktop (1280 px) and phone (360 px), dark and light:

1. "Grupos · lista (RED-132)": the player's groups (up to 3) with name, member count and own
   position, the empty state, the buttons "Criar grupo" and "Entrar com código", and the career bar
   with its new "Grupos" tab.
2. "Grupos · criar (RED-132)": the name field and the result, with the code and the invite link to
   copy.
3. "Grupos · entrar com código (RED-132)": the code field.
4. "Grupos · ranking do grupo (RED-132)": the three tabs "Semana", "Melhor temporada" and
   "Carreira", the member rows (position, change, username, team, points), the player's own row
   highlighted, the code and link to copy, and "Sair do grupo".
5. "Grupos · gestão do dono (RED-132)": the same screen as the owner sees it, with "Remover" on each
   row, "Trocar código" and their confirmations.
6. "Grupos · convite por link (RED-132)": the public landing, for a visitor and for a signed-in
   player.
7. "Grupos · erros (RED-132)": wrong code, full group, lockout after too many attempts, already in 3
   groups, already a member, username not chosen yet, and the removed member's view.

## What the code does today

Read on 2026-11-29 on `origin/main` (`ddff87e0`):

- **The points and boards (RED-19, spec `019-coach-ranking`).** `career_game_points`
  (`packages/database/src/schema/careerPoints.ts`) holds one final row per game of a career's team,
  with `user_id`, `season_id`, `points` and `recorded_at`. `readPointBuckets`
  (`packages/league/src/repositories/ranking/rankingRows.ts`) sums them per user, season and
  calendar week (Monday 00:00 UTC), and only for users with `users.show_in_ranking = true` who are
  not in `admins`. `buildBoards`
  (`packages/league/src/domains/ranking/buildBoards/buildBoards.ts`) turns the buckets into the
  `week`, `season` (best single season) and `career` (sum) boards with position, change in places
  and a stable tie-break, and `loadRankingBoards`
  (`packages/league/src/services/ranking/loadRankingBoards.ts`) calls both. It drops a coach with
  zero points and cuts at 100 rows (`BOARD_SIZE`). Types are in
  `packages/shared/src/types/ranking.ts` (`RankingRow`, `RankingBoard`, `RankingPage`,
  `RANKING_BOARDS`). The public page is `/ranking` (`app/ranking/page.tsx`,
  `game/screens/rankingScreen/`), read without a session by `getRankingPage`.
- **The public name.** `users.username` is `not null` and unique, at most 20 characters. The
  ranking shows it and nothing else about the account. An account made by a sign-in provider starts
  with a name made from its email and `users.username_chosen = false` until its owner picks one
  (`VerifiedPlayer.usernameChosen`). The season card already refuses such an account
  (`createSeasonCard`, refusal `USERNAME_NOT_CHOSEN`); the screen for choosing is
  `gamePaths.username`.
- **Origin capture.** `components/campaignCapture` (site layout only) keeps `ref` and `utm_*` in
  `sessionStorage` for the waiting list and the partner form.
  `components/accountOriginCapture` keeps the first visit's `utm_source`, `utm_medium`,
  `utm_campaign` and referrer domain in a cookie for the account, and is mounted in
  `app/(site)/layout.tsx`, `app/ranking/layout.tsx` and `playerGameShell`. It stays behind
  `ACCOUNT_ORIGIN_ENABLED = false` (`lib/campaign/accountOriginSwitch.ts`) until the founder
  approves the privacy text (RED-130). Until then a UTM reaches PostHog's own first-visit
  properties only. The season card's link uses the same three values (RED-133, spec
  `133-season-share-card`).
- **Analytics.** Events are typed in `lib/analytics/eventProperties.ts` (`BrowserEventProperties`,
  `ServerEventProperties`), described in `eventCatalog.ts` and charted in
  `lib/analytics/dashboards/engagementDashboard.ts`. `ranking_viewed` (browser) and
  `ranking_visibility_changed` (server) are the ranking's. `captureServerEvent` adds the account
  id and `is_admin`, `invited`, `team_id`. `catalogCoverage.test.ts` fails when an event is on no
  chart. `featureCatalog.ts` holds the `ranking` feature.
- **Tables and RLS.** New tables use `.enableRLS()` with no policy (`career_game_points`,
  `season_cards`); the server reaches them through its own database connection
  (`game/server/db/database.ts`). `usersPolicy.test.ts` reads a table through the `authenticated`
  role on the test database as the model of an access test.
- **Limits that survive a deletion.** `season_card_creations` keeps one content-free row per card
  so the daily limit (`SEASON_CARD_DAILY_LIMIT`) counts cards made, deleted or not, and
  `lockAccount` (`packages/league/src/repositories/seasonCard/`) serializes a user's writes with a
  row lock. Server Actions go through `playerAction`
  (`game/server/actions/playerAction.ts`), which answers an expected refusal as a result
  (`ActionRefusal`).
- **The career bar.** `careerTabs.tsx` lists HQ, Roster, Schedule, Standings, News, Job, Market,
  and Renewals and Draft when they apply. `careerPaths.ts` lists the paths that show the bar. The
  Central opens with the weekly agenda (spec `140-weekly-agenda`).
- **Public routes.** `/ranking` and `/card/[cardId]` are outside `/play`, so the game's flag does
  not gate them. `loginWithReturnUrl` and `isGameReturnUrl` (`game/navigation/gamePaths.ts`) carry a
  return address under `/play` through the sign-in.
- **Where careers are deleted.** `deleteCareers` and the admin restart remove a user's career
  rows, including `career_game_points`. A user's groups do not depend on a career, so they stay.
- **Language.** The game's own screens (the Central, the career bar) are in English; the public
  pages made for sharing (the season card) are in Portuguese. See Assumptions.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Create a group and invite friends (Priority: P1)

A coach opens "Grupos", chooses "Criar grupo", types a name and gets the group with its short code
and an invite link, ready to copy.

**Why this priority**: without a group nothing else exists. It is the first step of the experiment
the issue wants to run.

**Independent Test**: create a group on a test database and check the group, the owner as its first
member, the code format, and the `group_created` event.

**Acceptance Scenarios**:

1. **Given** a signed-in coach with a chosen username, **When** they create a group named "Os
   Cornetas", **Then** the group exists, they are its owner and only member, and the screen shows
   the code and the invite link with "Copiar".
2. **Given** a coach already in 3 groups, **When** they try to create another, **Then** they see "Você
   já está em 3 grupos. Saia de um para criar ou entrar em outro." and nothing is created.
3. **Given** a name that is empty or longer than 30 characters, **When** they submit, **Then** the
   field says so and nothing is created.
4. **Given** an account that has not chosen its username, **When** it tries to create a group,
   **Then** it is sent to choose the username first, because the name is shown to the group.

---

### User Story 2 - Join a group with a code (Priority: P1)

A friend opens "Grupos", chooses "Entrar com código", types the code and becomes a member. A wrong
code, a full group and too many attempts each get a clear message.

**Why this priority**: it is the other half of the experiment: friends entering.

**Independent Test**: on a test database, join with a right code, a wrong code, into a full group
and past the attempt limit.

**Acceptance Scenarios**:

1. **Given** a group with room, **When** a coach types its code, in lower or upper case, **Then**
   they become a member and see the group's ranking.
2. **Given** a wrong code, **When** a coach submits it, **Then** they see "Código não encontrado.
   Confira com quem te convidou." and the attempt counts against them.
3. **Given** a group with 20 members, **When** a 21st coach uses its code, **Then** they see "Este
   grupo está cheio (20 de 20)." and are not added.
4. **Given** a coach who failed 5 times in 15 minutes, **When** they try again, **Then** they see
   "Muitas tentativas. Tente de novo em N minutos." even with the right code, until the time passes.
5. **Given** a coach already in the group, **When** they type its code, **Then** they see "Você já
   está neste grupo." and stay as they are.
6. **Given** a coach in 3 groups, **When** they type a right code, **Then** they see the 3-group
   message and are not added.

---

### User Story 3 - See the group's ranking (Priority: P1)

A member opens the group and sees the ranking of its members with three tabs: "Semana", "Melhor
temporada" and "Carreira". Each member's points come from their own career. Two members see the
same ranking.

**Why this priority**: it is the product of the experiment. Without it a group is only a list of
names.

**Independent Test**: two accounts with their own careers and games join one group; both read the
same three boards, and a removal changes them at once.

**Acceptance Scenarios**:

1. **Given** two members with points from games in their own careers, **When** each opens the
   group, **Then** both see the same rows in the same order on each tab, and each sees their own row
   highlighted.
2. **Given** the week tab, **When** a new calendar week starts (Monday 00:00 UTC), **Then** it counts
   only the games recorded since then, as the public ranking does.
3. **Given** a member who has not played yet or has no career, **When** the board is read, **Then**
   they are listed at the bottom with 0 points.
4. **Given** the same points, **When** the board is read twice, **Then** the order does not change,
   with the public ranking's tie-break.
5. **Given** a member who left the public ranking in their profile, **When** the group's board is
   read, **Then** they still appear, because joining the group was their choice to be seen by it.

---

### User Story 4 - Only members read the group (Priority: P1)

A person who is not a member cannot read the group's ranking, its members or its code, through the
game or through the database's public API.

**Why this priority**: the issue's access criterion and its privacy risk. Usernames are visible to
a closed circle only.

**Independent Test**: an access test reads each new table as `anon` and as `authenticated` on the
test database, and a service test reads the group as a member, as a non-member and as a removed
member.

**Acceptance Scenarios**:

1. **Given** a group with members, **When** the database is read through the `anon` role or through
   the `authenticated` role of a non-member, **Then** no row of any group table comes back.
2. **Given** a non-member, **When** they ask the server for a group's ranking by its id, **Then**
   the answer is "not found", the same as for a group that does not exist.
3. **Given** a removed member, **When** they open the group's old address, **Then** they see "Grupo
   não encontrado." and no ranking.

---

### User Story 5 - A friend opens the invite link (Priority: P2)

The owner copies the invite link and sends it. A friend opens it. If they have no session they are
asked to sign in or sign up and return to join. If they are signed in they see the group's name and
one button to join.

**Why this priority**: the experiment asks whether playing with friends brings referrals. The link is
what a person who does not play yet receives.

**Independent Test**: open the landing with and without a session and check what shows, the UTM in
the address and the `group_invite_opened` event.

**Acceptance Scenarios**:

1. **Given** a visitor with no session, **When** they open the link, **Then** they see "Você foi
   convidado para um grupo no Redzone Boss." with "Entrar" and "Criar conta", and the group's name
   and members are not shown.
2. **Given** that visitor signs up or signs in, **When** the sign-in ends, **Then** they land on the
   join confirmation of the same code, with the code filled in.
3. **Given** a signed-in player, **When** they open the link, **Then** they see the group's name and
   "Entrar no grupo", and one tap joins them.
4. **Given** the link, **When** it is opened, **Then** one `group_invite_opened` is sent, and the
   address carries `utm_source=group`, `utm_medium=invite` and the group's campaign value.
5. **Given** a code the owner has rotated, **When** its old link is opened by a signed-in player,
   **Then** they see the wrong-code message.

---

### User Story 6 - The owner removes members and rotates the code (Priority: P2)

The owner sees "Remover" on every other row and "Trocar código" on the group. Removing takes the
person out of the ranking at once. Rotating gives a new code and link, and the old ones stop working.

**Why this priority**: it is the owner's control over a code that may have leaked.

**Independent Test**: a service test removes a member and rotates the code, then reads the board and
tries the old code.

**Acceptance Scenarios**:

1. **Given** the owner, **When** they remove a member and confirm, **Then** that member is off the
   group's three boards at once and the group's count drops.
2. **Given** a member who is not the owner, **When** they call the removal or the rotation, **Then**
   it is refused and nothing changes.
3. **Given** the owner, **When** they rotate the code and confirm, **Then** the new code works, the
   old one answers "Código não encontrado.", and the current members stay.
4. **Given** the owner, **When** they open their own row, **Then** there is no "Remover" on it.

---

### User Story 7 - Leaving is free (Priority: P2)

A member chooses "Sair do grupo" and is out. They keep their points and their account. They can
join again with the code if there is room.

**Why this priority**: the issue asks for it, and it keeps the 3-group limit from being a trap.

**Independent Test**: a service test leaves as a member and as the owner and reads the group.

**Acceptance Scenarios**:

1. **Given** a member, **When** they leave and confirm, **Then** they are off the group's boards at
   once and the group no longer shows in their list.
2. **Given** the owner leaves a group that has other members, **When** it is done, **Then** the
   member who joined first becomes the owner.
3. **Given** the last member leaves, **When** it is done, **Then** the group is deleted (see the
   cleanup decision).

---

### Edge Cases

- A player with no career yet can create or join a group (the invite brings people who have not
  chosen a team). They show with no team and 0 points.
- Joining at the same moment as another person into the 20th place: exactly one succeeds, the other
  sees "Este grupo está cheio (20 de 20)."
- Two tabs of the same account joining the same group: one membership, no error.
- A removed member who still has the code can join again. The owner rotates the code to stop that.
- A coach restarts the career (admin tool) or changes team: the membership stays, the points follow
  the career rows and drop with them.
- A player is dismissed (`career_dismissed`) or the career is updating (`career_busy`): the groups
  page does not need the career, so it works.
- The game is closed to the public and the player is not invited: the join answers `game_closed`,
  as every action does.
- A group name is shown as plain text everywhere. Names are not unique.
- Admin accounts keep their exclusion from every ranking, so they are not shown in a group either.
- A visitor opening a link with a malformed code sees the same invite landing as one with a right
  code, since the landing does not tell.

## Requirements _(mandatory)_

### Functional Requirements

**Groups and membership**

- **FR-001**: A signed-in account with a chosen username MUST be able to create a group with a name
  of 3 to 30 characters, trimmed. The creator MUST become its owner and first member.
- **FR-002**: Each group MUST have an invite code of 8 characters, case-insensitive, from an alphabet
  with no `0`, `O`, `1`, `I` or `L`, unique among groups and generated on the server.
- **FR-003**: A group MUST hold at most 20 members, the owner included. An account MUST be in at most
  3 groups at once, owned or joined. Both limits MUST hold under concurrent requests, enforced in the
  database transaction, not only in the screen. The values MUST be named constants.
- **FR-004**: Joining with a code MUST add the account once. Joining a group the account is already in
  MUST answer "already a member" and change nothing.
- **FR-005**: Leaving MUST be free at any time and take the member off every board at once. The owner
  leaving a group with other members MUST hand ownership to the member who joined first. The last
  member leaving MUST delete the group.
- **FR-006**: Only the owner MUST be able to remove another member and to rotate the code. Rotating
  MUST make the old code, and every link with it, stop working at once and keep the members.
  Removing takes the member off the boards at once.
- **FR-007**: An account that has not chosen its username (`usernameChosen` false) MUST NOT create or
  join a group, and MUST be sent to choose one first, as the season card does.

**Code attempts**

- **FR-008**: Wrong codes MUST be limited per account: 5 wrong attempts in 15 minutes lock joining
  for 15 minutes, right code or not. Attempts MUST be stored in the database, since the server has
  no memory between requests, and the stored rows hold the account and the time, never the typed
  code. The values MUST be named constants.
- **FR-009**: The lockout answer MUST say how many minutes remain. A right code MUST NOT clear the
  count, and the lock MUST apply to the invite landing's join too.

**The group ranking**

- **FR-010**: The group's ranking MUST reuse the coach ranking's points (`career_game_points`) and
  its board rules (`buildBoards`: week from Monday 00:00 UTC, best single season, career sum, the
  change in places, the tie-break), limited to the group's members. No point is calculated again and
  no new scoring rule exists.
- **FR-011**: Every member MUST be listed on each tab, including one with no points or no career,
  after the members with points and in the tie-break's order, with 0 points. The group's board MUST
  NOT cut or hide a member (a group has at most 20).
- **FR-012**: The group's ranking MUST ignore a member's public-ranking switch
  (`users.show_in_ranking`) and keep the exclusion of admin accounts.
- **FR-013**: Two members MUST read the same rows in the same order, each with their own row marked.
  A removal, a departure or a join MUST show on the next read, with no wait for a weekly recount.

**Privacy and access**

- **FR-014**: The only name shown for a member MUST be `users.username`. No email, display name,
  phone, birth date or avatar comes out of any group read. A response to a member MUST carry
  usernames, teams and points, and no account id other than what the screen needs to act on its own
  row and, for the owner, on removal.
- **FR-015**: Every new table MUST have row level security on and no read or write policy for
  `anon` or `authenticated`. Only the server's own connection reads them, and the server function
  MUST check the caller's membership before it returns anything of a group. An access test MUST
  prove both layers.
- **FR-016**: A non-member asking for a group MUST get the same "not found" as for a group that does
  not exist. The code MUST be shown only to members, and its screens MUST NOT cache it for another
  account.
- **FR-017**: The migration MUST only add tables. It MUST be safe for the previous release running on
  the new schema, and no existing table or column changes.

**The invite link**

- **FR-018**: The invite link MUST be `<site>/group/<code>` with `utm_source=group`,
  `utm_medium=invite` and `utm_campaign=<the group's id>`. The page MUST be public, noindex, and out
  of the sitemap.
- **FR-019**: The landing MUST be under a layout that mounts `AccountOriginCapture`, as `/ranking`
  does, so the existing capture stores the origin when the founder turns `ACCOUNT_ORIGIN_ENABLED` on.
  No new capture code MUST be written.
- **FR-020**: For a visitor with no session the landing MUST NOT tell whether the code is right nor
  show the group's name. It MUST send them to sign in or sign up and return to the join of the same
  code (a return address under `/play`, `isGameReturnUrl`).
- **FR-021**: For a signed-in player the landing MUST show the group's name and the member count and
  join on one confirmation, with the same refusals as the code form.

**Screens and copy**

- **FR-022**: Subject to the placement decision, a "Grupos" tab of the career bar MUST open
  `/play/groups`: the list of the player's groups with the two actions. A group opens its ranking
  with the tabs "Semana", "Melhor temporada" and "Carreira", the code and link with "Copiar", and
  "Sair do grupo". The owner's view adds "Remover" and "Trocar código", each with a confirmation.
- **FR-023**: The player-facing copy MUST be in Portuguese. The messages are: wrong code "Código não
  encontrado. Confira com quem te convidou."; full group "Este grupo está cheio (20 de 20)."; lockout
  "Muitas tentativas. Tente de novo em N minutos."; limit "Você já está em 3 grupos. Saia de um para
  criar ou entrar em outro."; already a member "Você já está neste grupo."; username "Escolha seu
  nome de usuário antes de entrar em um grupo, ele aparece para os membros."; empty list "Você ainda
  não está em nenhum grupo."; rotated "Código trocado. O código antigo não vale mais."; removed
  "Grupo não encontrado." Final wording follows the artboards.
- **FR-024**: The screens MUST have loading, empty and error states, work at 360 px, and reach every
  action by keyboard with tap targets of at least 44 px.

**Scope**

- **FR-025**: No file of `packages/engine`, the live or instant simulation, or the scoring rules
  (`gamePoints`) MUST change. No existing table changes.
- **FR-026**: The privacy text (`components/privacyPolicy/privacySections.ts`) MUST say that the
  username and the points are shown to the members of the groups the player joins. The wording is
  the founder's to approve before the merge.

**Measurement**

- **FR-027**: The three events of Measurement MUST be one entry each in `eventProperties.ts` and
  `eventCatalog.ts`, sent only through `trackEvent` and `captureServerEvent`, and charted in
  `engagementDashboard.ts`. `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-028**: Each requirement MUST ship with a test that fails without it: creation and its limits,
  the join (right, wrong, full, already a member, 3 groups, locked, concurrent last place), the
  removal, the rotation, the leaving and the owner's handover, the boards against the public ranking
  for the same points, the zero-point member, the access test through `anon` and `authenticated`
  and the membership check, the landing for a visitor and a signed-in player, the copy, and the
  events with `serverEventsForTest` and a mocked `trackEvent`.

### Key Entities

- **Group**: a name, an invite code, an owner and a creation date. At most 20 members.
- **Membership**: an account in a group, with the date it joined. An account has at most 3.
- **Join attempt**: a content-free row of an account and a time for each wrong code, used by the
  limit. It does not hold the code.
- **Group ranking**: the three boards of the coach ranking, built over the group's members only.

## Measurement _(mandatory)_

- **Events**:
  - `group_created` (server, `captureServerEvent`): `group_id`, `groups_of_account` (the account's
    groups after creating).
  - `group_joined` (server): `group_id`, `via` (`code` or `link`), `member_count` (after joining).
  - `group_invite_opened` (browser, `trackEvent`, since only the browser knows a visitor opened the
    link): `signed_in`. The UTM values come with PostHog's own first-visit properties, and the
    group's id is the `utm_campaign`.
- **Features**: `groups` in `featureCatalog.ts`, "The groups page opening".
- **Dashboard** "Redzone · Engajamento" (`engagementDashboard.ts`) gains:
  - "Grupos: criados, entradas e convites abertos por dia": the three events per day.
  - "Entradas em grupos por forma": `group_joined` by `via`.
  - "Do convite à entrada no grupo": funnel `group_invite_opened`, then `group_joined` with
    `via: link`, within 7 days.
  - "Tamanho dos grupos ao entrar": `group_joined` by `member_count`, to see whether groups fill.
- **Reading the effect**: the issue's question is whether playing with friends brings referrals. The
  owner reads how many groups are created, how many friends enter per group, the share of invite
  opens that end in a join, and, with `ACCOUNT_ORIGIN_ENABLED` on, how many new accounts come from
  `utm_source=group`. Failed attempts are rows in the attempts table, read by query; they are not an
  event, to keep to the three the issue names.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Two accounts with their own careers read the same group ranking, row for row, on the
  three tabs, in the service test.
- **SC-002**: A removal or a departure takes the member off all three tabs on the very next read,
  with 0 reloads of a cache.
- **SC-003**: Through `anon` and `authenticated`, 0 rows of any new table come back, and a
  non-member, a removed member and an unknown group get the same answer.
- **SC-004**: The 6th wrong code in 15 minutes is refused with a right code too, and the 21st member
  and the 4th group of an account are refused, also when requested at once.
- **SC-005**: No group response holds an email.
- **SC-006**: `catalogCoverage.test.ts` passes, and within a week of the merge the owner can read in
  PostHog the groups created, the joins by form and the invite-to-join funnel.
- **SC-007**: The group screens fit 360 px with every action reachable.

## Assumptions

- **Player notes**: derived from this spec; players see a new tab and screens.
- **Home highlight**: none in the header. Proposal for the owner, in Portuguese: "Liga de amigos —
  Crie um grupo, chame os amigos por um código e compare quem é o melhor técnico."
- **Language.** The copy is Portuguese, as the issue and the request ask, while the career bar and
  the Central around it are English ("HQ", "Roster", "Standings"). The tab reads "Grupos" beside
  them. The owner can switch it to English by changing the copy only; no requirement depends on it.
- **Every member sees the code and the link** and may share them. Only the owner removes and
  rotates. Rotation is the remedy for a leaked code.
- **The owner leaving hands over** to the member who joined first. This is a default of this spec,
  not in the issue.
- **A removed member may join again** with the current code. Banning is not in the scope.
- **Joining is consent**: the group ranking ignores `show_in_ranking`, because the public switch is
  about the open ranking and a group is an explicit, closed circle the player chose to enter.
- **The attempt limit is per account.** The values (5 in 15 minutes, locked 15 minutes) are a
  proposal. A person with many fresh accounts could still guess; with 8 characters from 31 symbols
  (about 8.5 × 10¹¹ codes) the plan adds a total cap per hour if the owner wants it.
- **The campaign value** is the group's id, so the owner can see what each group brings. The id is
  random and says nothing about the members.
- **Name content** is not moderated. The name is only visible to people who hold the code.
- **Not validated here**: the synchronized advance of a real shared league (RED-20), invitations by
  email, chat, a public group list or search, group-only trophies, and notifications.
- **Performance**: the group ranking is one read of at most 20 members' points, so it is bounded.
  The public ranking's reads are not changed.
- **Risks** (from the issue): privacy, covered by FR-014 to FR-016 and FR-026; code abuse, covered by
  FR-008 and FR-009; abandoned groups, covered by the cleanup decision.
