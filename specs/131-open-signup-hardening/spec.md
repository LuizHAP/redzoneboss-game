# Feature Specification: Open Sign-up in Portuguese, Protected Against Abuse

**Linear**: RED-131 (https://linear.app/redzonegame/issue/RED-131/cadastro-aberto-portugues-protecao-contra-abuso-e-verificacoes-que)

**Feature Branch**: `lpansarini/red-131-cadastro-aberto-portugues-protecao-contra`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "RED-131: Cadastro aberto: português, proteção contra abuso e verificações que faltam. The game is open to the public. Close what is left: protection against sign-up abuse (CAPTCHA or a per-IP limit, rows per career and cost per 1,000 accounts, a cleanup plan that deletes nothing), the account screens and their errors in Portuguese, the four account emails in Portuguese ready for the founder to paste, the social login button only when its provider is on, and "Jogar" as the main button of the site."

## Original Issue

**RED-131: Cadastro aberto: português, proteção contra abuso e verificações que faltam**

Project: Modo Carreira · Labels: Improvement · Priority: Urgent · Milestone: none · three comments, all copied below.

> ## Contexto
>
> O jogo **já está aberto ao público** (flag `game` ligada em produção; decisão do fundador). Confirmado: cadastro aberto, confirmação de e-mail ligada, SMTP próprio via Resend, Google e Apple desligados no Supabase. Falta fechar o que ficou de fora, com o tráfego ainda pequeno (1 a 3 visitantes por dia no PostHog). O gatilho de convite (`require_game_invite`) e a tabela de convites ficam como plano de volta: desligar a flag `game` fecha de novo.
>
> ## Escopo (só o que falta)
>
> 1. **Proteção contra abuso.** Cada cadastro cria uma carreira com cópia de elencos (`career_players`), então conta falsa custa banco.
>    - Ligar CAPTCHA no cadastro (Supabase Auth: hCaptcha ou Turnstile) ou, no mínimo, limite de cadastros por IP; decidir e registrar.
>    - Medir quantas linhas uma carreira nova cria e estimar custo por 1.000 contas.
>    - Plano de limpeza para carreiras de contas nunca confirmadas ou nunca jogadas (decidir regra; não apagar nada sem aprovação).
> 2. **Português.** Login, cadastro, esquecer senha, redefinir senha, mensagens de erro locais e as do Supabase (mapear por código; hoje "Email is required", "Sign-in failed"), textos de OAuth. Português como padrão; inglês só com seletor.
> 3. **E-mails em português.** Traduzir `supabase/templates` (confirmação, recuperação, troca de e-mail, convite) e os assuntos em `config.toml`. Como o painel de produção recebe esses modelos por colagem manual, entregar o texto final pronto para colar; a colagem é do fundador. Conferir que o link do e-mail de confirmação leva ao jogo.
> 4. **Botão de Google com provedor desligado.** Conferir em `/admin/flags` se a flag do Google está ligada; se estiver, o clique falha. Regra: o botão só aparece quando o provedor está ligado no Supabase **e** a flag está ligada; ligar o provedor é ação do fundador (requer credenciais OAuth). Teste que garante: flag desligada, sem botão.
> 5. **Botão principal e texto de lançamento.** "Jogar" como ação principal e texto coerente com teste aberto, combinado com Marketing e Comunidade; aprovação do fundador antes de publicar.
>
> ## Critérios de aceite
>
> - Com CAPTCHA ou limite por IP ativo, um script de teste que cria muitas contas seguidas é barrado depois do limite (em ambiente de teste, não em produção).
> - Número documentado de linhas por carreira nova e custo estimado por 1.000 contas.
> - Nenhuma tela de visitante, cadastro, login, primeira Central tem inglês fora de um dicionário; um teste percorre as telas de auth e falha se achar inglês.
> - O texto dos 4 e-mails em português está no repo e entregue ao fundador para colar; um cadastro de teste confirma que o e-mail chega em português e o link funciona; "esqueci a senha" funciona de ponta a ponta.
> - Teste: flag de provedor desligada, sem botão de login social; ligada, com botão.
> - "Jogar" é o botão principal no cabeçalho e no topo do site.
> - Nenhuma mudança na lista de e-mails da newsletter nem na política de privacidade sem aprovação do fundador.
>
> ## Já verificado (não repetir)
>
> - Cadastro por e-mail: aberto, confirmação ligada, SMTP próprio (Resend, dito pelo fundador).
> - Convidados antigos não perdem nada: contas e carreiras continuam.
>
> ## Não verificado
>
> Limites do plano Resend e SPF/DKIM do domínio; se há CAPTCHA ou limite por IP já configurado no painel do Supabase; estado da flag do Google no banco de produção.
>
> ## Esforço e riscos
>
> M (3 a 6 dias). Riscos: CAPTCHA reduz conversão (testar no celular); mensagens do Supabase chegam em inglês do servidor; e-mail em português só vale depois da colagem no painel; mudar o texto de lançamento exige aprovação.
>
> ## Dependências
>
> Sem decisão pendente do fundador além de colar os e-mails, ligar CAPTCHA no painel e, se quiser, ligar o Google. Antes de divulgar mais o jogo. Combina com [RED-130](https://linear.app/redzonegame/issue/RED-130/funil-de-retencao-eventos-de-uso-e-utm-de-primeira-visita-na-conta) (medir) e [RED-129](https://linear.app/redzonegame/issue/RED-129/retencao-primeira-partida-guiada-no-primeiro-acesso) (tutorial). Não depende da [RED-127](https://linear.app/redzonegame/issue/RED-127/prospeccao-atribuicao-de-cadastros-por-fonte-so-o-que-faltar) nem da [RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas).

**Comment 1** (Luiz Pansarini, 2026-11-26 19:24):

> Decisão do fundador (2026-11-26, via CEO): o jogo fica **aberto ao público**. Cadastro sem convite, login e cadastro em português, "Jogar" como botão principal e texto de lançamento coerente. Escopo e critérios abaixo foram ajustados; o card está pronto para um executor externo.
>
> Fatos conferidos no código (main):
>
> - O bloqueio por convite é um gatilho no banco em `auth.users` (`require_game_invite`): recusa o cadastro quando a flag `game` está desligada e o e-mail não tem convite. Com a flag `game` ligada, qualquer e-mail se cadastra.
> - A flag `game` também controla o resto: com ela desligada, `proxy.ts` manda quem não é convidado nem admin para a página de manutenção (503) e o site não mostra o botão "Jogar". Ligar a flag em `/admin/flags` abre tudo de uma vez; a mudança tem cache de cerca de 15 s.
> - O `config.toml` é só local (`enable_confirmations = false`). A configuração de produção (confirmação de e-mail, SMTP) está no painel do Supabase e **não foi verificada**.
> - Cada carreira cria a sua própria cópia de elencos (`career_players`), então cada cadastro tem custo de banco.

**Comment 2** (Luiz Pansarini, 2026-11-26 19:27):

> **Prioridade máxima (decisão do CEO, 26/11):** a flag `game` já está ligada em produção e o jogo está aberto a todos. As verificações desta issue são urgentes e de risco imediato: abuso de cadastro (cada conta cria carreira com cópia de elencos), confirmação de e-mail, SMTP, recuperação de senha, cadastro com Google e textos em português. Ordem do topo do quadro: RED-131, RED-130, RED-129. Sem mudanças em produção sem aprovação do fundador.

**Comment 3** (Luiz Pansarini, 2026-11-26 19:35):

> Atualização (2026-11-26): a flag `game` já está ligada em produção e o jogo está aberto. Confirmado pelo fundador: o Supabase de produção usa SMTP próprio via Resend (risco do limite padrão descartado). Confirmado em leitura pública da config de auth: cadastro aberto, confirmação de e-mail ligada, Google e Apple desligados no Supabase. Não verificados: limites do plano Resend e SPF/DKIM do domínio.
>
> Card reduzido ao que falta: CAPTCHA/limite por IP, textos e e-mails em português, botão de Google com provedor desligado, abuso por conta.
>
> Fatos novos do código: (1) os modelos de e-mail do repo (`supabase/templates`) e os assuntos em `config.toml` estão em inglês ("Confirm your Redzone Boss account", "Reset your Redzone Boss password"); (2) o `config.toml` diz que os modelos de produção são colados à mão em Authentication → Emails → Templates, então mudar o repo não muda o e-mail real: a colagem no painel é ação do fundador; (3) os botões de login social vêm de flags por provedor (`readOAuthProviders`, tabela `feature_flags`), então o botão de Google só aparece se a flag dele estiver ligada.

## Clarifications

### Session 2026-11-28

The owner was away. Every answer below was decided unattended, with the most conservative choice; the owner is to confirm each one.

- Q: CAPTCHA or a per-IP limit? → A: Both, in layers. (1) Supabase Auth's own per-IP limit on sign-up and sign-in, which sees the visitor's address and cannot be bypassed; its values are listed for the founder to check in the panel, and the local `config.toml` carries the same values so the test runs locally. (2) A limit on new careers inside the game's server, per account and for the whole game, which protects the expensive part (the roster copy). (3) CAPTCHA (Cloudflare Turnstile) wired in the forms but off until the founder adds the keys and approves the privacy-policy line. No per-IP limit in the site's own code: the sign-up form calls Supabase straight from the browser with the public key, so a script can skip the site entirely (see Findings). Decided unattended; owner to confirm.
- Q: hCaptcha or Turnstile? → A: Turnstile: free, usually no puzzle to solve, and supported by Supabase Auth. Decided unattended; owner to confirm.
- Q: Career limit values? → A: At most 5 new careers per account in any 24 hours, and at most 200 new careers per hour in the whole game. Admins are exempt. Decided unattended; owner to confirm.
- Q: An English option for the account screens? → A: No selector in this issue. Portuguese is the only language of the account screens. Every text lives in one dictionary, so a selector and an English dictionary can be added later without touching the screens again. Decided unattended; owner to confirm.
- Q: The acceptance criteria name the "primeira Central". Do the Central, the franchise choice, the username choice and the game header's theme menu ("Light", "Dark", "System") turn Portuguese too? → A: No. They are game screens, and the game is in English by earlier specs (009 FR-026, 069). Translating them is the game's language decision, a separate issue. This issue covers the account screens listed in the scope (item 2). Decided unattended; owner to confirm.
- Q: What changes on the site for "Jogar"? → A: Only the emphasis. While the game is open, "Jogar" (or "Continuar" for a signed-in visitor) becomes the red, primary button in the header and in the top section, and the newsletter button stays as the secondary one. The words of the launch text do not change in this issue: the draft below waits for the founder (PENDING FOUNDER). Decided unattended; owner to confirm.
- Q: The cleanup of never-confirmed or never-played accounts? → A: A written rule and a read-only count only. Nothing is deleted, no job is scheduled, no migration removes rows. Decided unattended; owner to confirm.
- Q: The account emails? → A: Translated in the repository (the templates and the subjects), plus a paste-ready hand-off for the founder. Pasting them in the production panel is the founder's. Decided unattended; owner to confirm.

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz). No artboard exists for this issue yet. These must be drawn before the plan builds the stories that change the layout:

- **Site, game open: header and top section with "Jogar" as the primary button** (User Story 5), at 1440 px and at 400 px wide, with and without a session ("Jogar" and "Continuar").
- **CAPTCHA widget on the sign-up, sign-in and forgot-password forms** (User Story 6): where the Turnstile box sits when it shows, and the form without it.

The account screens of User Stories 2 and 3 keep their layout and change words only: the same cards, fields, buttons and alerts, in Portuguese. Under the owner's rule that any visible change gets an artboard, the owner may still want them on the canvas; this spec does not claim they need none.

## Findings in the code

What the spec builds on, read on 2026-11-28 in the worktree (the behaviour below is what exists today):

- **The account screens are in English, with no dictionary.** `loginScreen.tsx`, `signupScreen.tsx`, `forgotPasswordScreen.tsx` and `resetPasswordScreen.tsx` (under `packages/website/game/screens/`) hold their texts inline: titles ("Welcome Back", "Create Account", "Forgot Password", "Choose a New Password"), labels, placeholders, buttons, links, the success alerts and the "Authentication Unavailable" card. Local checks say "Email is required", "Password is required", "Password must be at least 6 characters", "Passwords do not match"; a thrown error shows "Sign-in failed" or "Sign-up failed". The provider buttons (`game/components/auth/oauthButtons/oauthButtons.tsx`) say "Continue with Google" and "or". The provider return errors (`loginScreen/oauthErrorText.ts`) and the invite refusal (`signupScreen/signUpErrorText.ts`) are English. The game has no language selector and no dictionary. The site does: `packages/website/lib/siteCopy/` (`getSiteCopy()` returns `siteCopyPtBr`), Portuguese only. The root layout already says `lang="pt-BR"`.
- **Supabase's errors reach the screen as they come.** The login screen shows `error.message` from `signInWithPassword`; the sign-up screen shows it through `signUpErrorText`, which only rewrites "Database error saving new user"; `game/lib/passwordReset/passwordReset.ts` and `game/lib/oauth/signInWithProvider.ts` return `error.message`. Nothing reads the error's `code`.
- **The sign-up runs in the browser.** `AuthProvider.signUp` (`game/lib/auth.tsx`) calls `supabase.auth.signUp` from the browser with the public key, and `emailRedirectTo` is `<origin>/play`. No server code of the site sees a sign-up. A limit in the site's server would only cover requests that go through the site; a script calling Supabase's sign-up address directly would skip it. The only places that see every sign-up are Supabase Auth (its per-IP limits and its CAPTCHA) and the database trigger on `auth.users`, which does not see the visitor's address.
- **What is already there to limit.** `supabase/config.toml` (local only) has `[auth.rate_limit]` with `sign_in_sign_ups = 30` per 5 minutes per IP and `email_sent = 2` per hour, and a commented-out `[auth.captcha]`. The production values live in the Supabase panel and were not verified (issue, "Não verificado"). `packages/website/lib/rateLimit.ts` is an in-memory limiter used by the newsletter route `app/api/signup/route.ts`; its memory is per server instance, so it is a weak guard on a serverless host.
- **What an account and a career create.** A sign-up creates the Supabase rows (`auth.users`, its identity) and, through the trigger `handle_new_user`, one `public.users` row. With confirmation on, an unconfirmed account cannot sign in, so it cannot create a career. A career is created only when a signed-in player picks a team: `chooseTeam` (`game/server/actions/me/chooseTeam.ts`) → `chooseCareerTeam` → `startCareer` (`packages/league/src/services/career/startCareer.ts`). `startCareer` inserts 1 `careers` row, 1 `seasons` row, the base schedule (`copyBaseSchedule`: 256 `games` rows in the local database), 1 `team_stats` row per team (32), one `career_players` row per base player (2,536 in the local database on 2026-11-28) and 1 press question. That is about 2,827 rows per new career, before any game is played. Picking another team ends the active career and starts a new one; the ended career keeps all its rows (`endCareer`: "archived, not deleted"). So one account can create many careers.
- **The confirmation link may not sign the player in.** The link's `redirect_to` is `/play`. `/play` (`app/play/page.tsx`) is a server page that reads the cookie session through `verifyPlayer` and sends a visitor without one to `/play/login`. Nothing on `/play` exchanges the `code` that Supabase adds to the address. Read in the code, not run: the email is confirmed by Supabase's own step, but the player probably lands on the login screen, signed out, with no word that the email was confirmed. The reset link does work this way, because `/play/reset-password` is a browser page and the browser client exchanges the code ("Open it in this browser").
- **The account emails.** `packages/website/lib/emails/authEmails.tsx` defines the four emails (confirmation, recovery, email change, invite) with English subject, preview, heading, text, button and note; `authEmail/authEmail.tsx` adds an English fallback line and footer and `lang="en"` by default. `yarn workspace @endzone/website emails:auth` (`scripts/writeAuthEmails/writeAuthEmails.ts`) writes them into `supabase/templates/*.html`. `lib/emails/authEmails.test.ts` fails when a template file or a subject in `config.toml` differs from the code. The production panel gets them only by pasting.
- **The provider buttons already follow both switches.** `readOAuthProviders` (`game/server/auth/readOAuthProviders.ts`) returns a provider only when its flag `auth_<provider>` is on in `feature_flags` **and** Supabase lists it as connected (`readConnectedProviders` reads `/auth/v1/settings`). Its test covers "every flag off → none", "on and connected → shown" and "on but not connected → hidden". `loginScreen.test.tsx` and `oauthButtons.test.tsx` cover the buttons given a list. No test covers the login or sign-up page from the flag to the button.
- **The site's buttons.** `components/siteHeader/siteHeader.tsx` shows `GameButtonSlot` ("Jogar"/"Continuar", outline) and a red "RECEBER NOVIDADES" newsletter link; both are hidden below 760 px. `components/topSection/topSection.tsx` shows a red "ENTRAR NA LISTA" and then the outline game button, or "VER O JOGO" when the game is closed (`readGameButtonState` returns null). The labels come from `siteCopyPtBr`. The game button is a plain `Link`, so a click sends no event.
- **Launch text that no longer fits an open game** (in `siteCopyPtBr.ts`): the FAQ "Quando o jogo será lançado? Ainda não há data…", "O jogo será lançado em português e inglês", "Quem estiver na lista fica sabendo primeiro", "ENTRAR NA LISTA" and "Tela do Modo Carreira em desenvolvimento". The privacy policy (`components/privacyPolicy/privacySections.ts`) still says "Enquanto o jogo não abre ao público, guardamos também a lista de emails convidados" and names no CAPTCHA service. Both wait for the founder.
- **Analytics.** `account_created` is sent by the server the first time a confirmed account is verified (`verifyPlayer`), and the "Redzone · Aquisição" dashboard (`lib/analytics/dashboards/acquisitionDashboard.ts`) charts it. Nothing records a refused sign-up, a sign-in error or a click on the site's game button.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A script cannot fill the database with fake careers (Priority: P1)

Someone runs a script that creates many accounts, or one account that keeps switching teams. Supabase stops the sign-ups from one address after its limit, and the game refuses new careers beyond the per-account and the game-wide limits, so the database does not grow with copies of the rosters. Real players never meet the limits.

**Why this priority**: it is the open risk with the game already public. Each career copies about 2,800 rows.

**Independent Test**: on the local stack, run a script that signs up accounts in a row from one address and see Supabase refuse after the limit; in a server test, create careers for one account and for many accounts and see the sixth and the 201st refused.

**Acceptance Scenarios**:

1. **Given** the local Supabase with the recommended limits, **When** a test script signs up more accounts from one address than the limit allows within the window, **Then** the sign-ups after the limit are refused with a rate-limit error and no account is created for them.
2. **Given** an account that started 5 careers in the last 24 hours, **When** it picks a team again, **Then** no career is created, no row is copied, and the franchise screen says the limit was reached and when to try again.
3. **Given** 200 careers started in the whole game in the last hour, **When** any non-admin account picks a team, **Then** no career is created and the screen says to try again later.
4. **Given** an admin, **When** the admin starts careers beyond either limit, **Then** the careers are created.
5. **Given** a player picking the team of the active career again, **When** the pick is sent, **Then** it counts for nothing (no career is created, as today).

---

### User Story 2 - A Brazilian visitor creates an account and signs in in Portuguese (Priority: P1)

A visitor opens the sign-up screen, the sign-in screen, the forgotten-password screen and the new-password screen and reads only Portuguese: titles, labels, placeholders, buttons, links, alerts and every error, whether it comes from the form's own checks or from Supabase.

**Why this priority**: the site and the launch talk to Brazilians in Portuguese, and the first screen of the game was in English.

**Independent Test**: a test renders each account screen in each of its states and fails when any visible text is not from the Portuguese dictionary or a short list of names.

**Acceptance Scenarios**:

1. **Given** the sign-up screen, **When** the visitor sends it empty, with a short password or with two different passwords, **Then** the message is in Portuguese.
2. **Given** the sign-in screen, **When** the password is wrong, the email is not confirmed yet, or too many attempts were made, **Then** the visitor reads a Portuguese message that says what to do (check the password, open the confirmation email, wait and try again).
3. **Given** Supabase answers with an error code the game does not know, or the network fails, **When** the screen shows the error, **Then** it shows a general Portuguese message, never Supabase's English text.
4. **Given** a successful sign-up, **When** the form clears, **Then** the success message, in Portuguese, tells the visitor to open the confirmation email.
5. **Given** the provider buttons are on, **When** the sign-in screen shows, **Then** they read "Continuar com Google" (and the same for the others) and the divider reads "ou"; a provider return error is in Portuguese.
6. **Given** the reset link expired, **When** the new-password screen opens, **Then** the expired-link message and the link to ask for a new one are in Portuguese.

---

### User Story 3 - The account emails arrive in Portuguese and their links work (Priority: P1)

A new player gets the confirmation email in Portuguese, clicks it and reaches the game. A player who forgot the password asks for a link, gets it in Portuguese, chooses a new password and lands in the game. The founder gets the final subjects and templates ready to paste in the production panel.

**Why this priority**: the email is the step between the sign-up and the first game. In English, or with a link that lands nowhere, it loses the player.

**Independent Test**: on the local stack, sign up and open the email in the local mail viewer (`http://localhost:54424`); then do the same with "esqueci a senha". Both read Portuguese, and both links work.

**Acceptance Scenarios**:

1. **Given** the four templates in the repository, **When** they are rendered, **Then** subject, preview line, heading, text, button, note, fallback line and footer are Portuguese, and the HTML says `lang="pt-BR"`.
2. **Given** a new account on the local stack, **When** the player opens the confirmation link in the same browser, **Then** the player arrives in the game signed in (the username or franchise step, as for any new account).
3. **Given** the confirmation link opened in another browser, **When** it lands, **Then** the player is on the sign-in screen with a Portuguese note that the email is confirmed and that signing in is the next step.
4. **Given** "esqueci a senha" on the local stack, **When** the player asks for the link, opens it, saves a new password, **Then** the player lands in the game signed in and the old password no longer works.
5. **Given** the hand-off document, **When** the founder reads it, **Then** it lists for each template the subject, the file to paste and where in the panel, and the panel settings to check.

---

### User Story 4 - The social login button never leads to a provider that is off (Priority: P2)

A visitor sees a "Continuar com Google" button only when the Google flag is on in `/admin/flags` and Google is connected in Supabase. With the flag off, the sign-in and sign-up screens show no provider button and no "ou" divider.

**Why this priority**: the rule already exists in `readOAuthProviders`; this story adds the page-level test the issue asks for and the founder's check of the production flag.

**Independent Test**: render the sign-in and the sign-up pages with the provider flags off and on, with Supabase's connected list mocked.

**Acceptance Scenarios**:

1. **Given** every provider flag off, **When** the sign-in page or the sign-up page renders, **Then** no provider button and no divider show.
2. **Given** the Google flag on and Google connected, **When** either page renders, **Then** the Google button shows.
3. **Given** the Google flag on and Google not connected, **When** either page renders, **Then** no Google button shows.

---

### User Story 5 - "Jogar" is the main action of the site (Priority: P2)

While the game is open, a visitor of redzoneboss.com sees "Jogar" (or "Continuar" when signed in) as the red, primary button in the header and in the top section. The newsletter button stays, as the secondary one.

**Why this priority**: the game is open and the site still leads with the waiting list.

**Independent Test**: render the header and the top section with the game open and closed, with and without a session.

**Acceptance Scenarios**:

1. **Given** the game open and no session, **When** the home loads, **Then** "Jogar" is the primary button in the header and in the top section, and leads to `/play`.
2. **Given** the game open and a session, **When** the home loads, **Then** the same button reads "Continuar".
3. **Given** the game closed, **When** the home loads, **Then** the header and the top section look as today ("ENTRAR NA LISTA" primary, "VER O JOGO" secondary).
4. **Given** a click on the game button, **When** it happens, **Then** the click is recorded with the place it came from (header or top).

---

### User Story 6 - CAPTCHA is ready for the founder to switch on (Priority: P3)

The founder creates the Turnstile keys, sets the site key in the site's settings and the secret in the Supabase panel, and approves the privacy-policy line. From then on the sign-up, sign-in and forgot-password forms carry a CAPTCHA check that Supabase verifies. Until then nothing changes on the screens.

**Why this priority**: the limits of User Story 1 cover the risk at today's traffic; CAPTCHA is the stronger guard for when the game is promoted, and it needs the founder's keys and approval.

**Independent Test**: render the three forms with no site key (no widget, the request carries no token) and with a test site key (the widget shows, the request carries its token).

**Acceptance Scenarios**:

1. **Given** no site key set, **When** the forms render and are sent, **Then** they look and work as without this story.
2. **Given** a site key set, **When** a form renders, **Then** the Turnstile check shows in the place the artboard sets and its token is sent with the sign-up, sign-in or reset request.
3. **Given** the check fails or expires, **When** the visitor sends the form, **Then** a Portuguese message asks to complete the check again.

---

### Edge Cases

- **Shared addresses.** Many real players behind one address (mobile carriers, schools) share Supabase's per-IP limit. The recommended value stays at Supabase's default (30 sign-ups and sign-ins per 5 minutes per address) rather than a lower one; the hand-off says so.
- **Supabase's email limit.** With the project's own SMTP, Supabase caps the emails per hour. A burst of fake sign-ups could use it up and block the confirmation of real players. The message for `over_email_send_rate_limit` tells the player to try again later; the hand-off asks the founder to check the cap and the Resend plan.
- **An email that already has an account.** With confirmation on, Supabase answers a repeated sign-up as a success without sending anything. The success message stays neutral ("se o e-mail puder ser usado, enviamos o link"), so the form tells nobody who plays.
- **Careers already created** are untouched. The limit only counts careers started from the release on, and existing players keep their careers.
- **The career limit and the coach who was fired.** A fired coach who picks a new team starts a career, which counts. Five in a day is far above any real use.
- **The game closed again** (the plan B): the invite refusal ("Database error saving new user") still shows the invite message, now in Portuguese.
- **CAPTCHA switched on in the panel before the site key is set**: every sign-up, sign-in and reset would fail. The hand-off states the order (site key first, panel second) in bold.
- **A site key set but CAPTCHA off in the panel**: Supabase ignores the token; nothing breaks.
- **Supabase's error without a code** (older answers, network failures): the general Portuguese message.

## Requirements _(mandatory)_

### Functional Requirements

**Abuse protection**

- **FR-001**: The decision MUST be recorded in the plan and in the founder hand-off: Supabase Auth's per-IP limit, the game's career limits and CAPTCHA prepared but off (Clarifications). No per-IP limit is added to the site's own code, for the reason in Findings.
- **FR-002**: A non-admin account MUST NOT start more than 5 careers in any 24 hours. Every career creation counts (the first team, a new team after being fired, a team switch). Picking the team of the active career again counts for nothing, as today.
- **FR-003**: The game MUST NOT start more than 200 careers per hour across all non-admin accounts.
- **FR-004**: A refused pick MUST create no row at all and MUST answer through the existing refusal of the franchise screen, saying the limit was reached and when to try again. The refusal's words follow the franchise screen's language (English, like the rest of that screen).
- **FR-005**: Both limits MUST be counted from the database (the careers' creation time), not from a server's memory, so they hold across server instances. The two numbers MUST live in one place in the code.
- **FR-006**: The local `supabase/config.toml` MUST carry the per-IP limits recommended for production, and the hand-off MUST list them for the founder to check in the panel: sign-ups and sign-ins per address, emails per hour, confirmation on, the site address and the allowed return addresses (`https://redzoneboss.com/play/**`).
- **FR-007**: A test-environment script MUST sign up accounts in a row against the local Supabase from one address and show the refusals after the limit. It MUST refuse to run against anything but the local stack (as the `db:*` scripts do). If the local Supabase turns out not to enforce the per-IP limit, the plan MUST record it and say how the criterion is met instead.
- **FR-008**: The number of rows and the space a new account and a new career create MUST be measured by a repeatable step (a test or a script on the test database), table by table, and written down with the estimated cost per 1,000 accounts and per 1,000 careers. This spec's count from the code (about 2,827 rows per career) is the starting point, not the result.
- **FR-009**: A cleanup plan MUST be written: which accounts and careers are candidates (accounts never confirmed after 30 days; careers with no finished game whose owner has not signed in for 60 days; ended careers kept by team switches), a read-only query that counts them, and the steps that a later issue would take after the founder's approval. Nothing is deleted by this issue: no delete, no scheduled job, no migration that removes rows.

**Portuguese account screens**

- **FR-010**: Every visible text of the sign-in, sign-up, forgot-password and new-password screens, in every state (form, sending, success, expired link, "authentication unavailable"), and of the provider buttons and their divider, MUST be Portuguese. Visible includes placeholders, `aria-label`, `alt` and `title`.
- **FR-011**: These texts MUST come from one Portuguese dictionary in the game's code, typed, in the manner of `lib/siteCopy`. No selector and no English dictionary are added (Clarifications).
- **FR-012**: The form's own checks (empty email, empty password, short password, different passwords) MUST answer in Portuguese.
- **FR-013**: Supabase's errors MUST be shown by their `code`, never by their message. At least these codes MUST have their own Portuguese text: `invalid_credentials`, `email_not_confirmed`, `user_banned`, `weak_password`, `email_address_invalid`, `signup_disabled`, `email_provider_disabled`, `provider_disabled`, `over_request_rate_limit`, `over_email_send_rate_limit`, `captcha_failed`, `same_password`, `session_not_found`, `session_expired`, `validation_failed`. Any other code, an error without a code and a network failure MUST show one general Portuguese message. This applies to sign-in, sign-up, the reset request, the new password and the provider start.
- **FR-014**: The invite refusal ("Database error saving new user", code `unexpected_failure`) and the provider return errors (`no_invite`, `no_invite_apple`, `cancelled`, `failed`) MUST keep their meaning, in Portuguese.
- **FR-015**: A test MUST render each account screen in each state of FR-010 and fail when a visible text is not a value of the dictionary or of a short allow list of names (Redzone Boss, Google, Apple, Discord). The test MUST be shown to fail when one English string is put back.

**Account emails**

- **FR-016**: The four emails (confirmation, recovery, email change, invite) MUST be Portuguese in `lib/emails/authEmails.tsx`, including the fallback line, the footer and `lang="pt-BR"`, and the files in `supabase/templates` MUST be rewritten from them with the existing command. The subjects in `config.toml` MUST match; the existing `authEmails.test.ts` keeps them in step. Proposed subjects: "Confirme sua conta no Redzone Boss", "Redefina sua senha do Redzone Boss", "Confirme seu novo e-mail", "Você foi convidado para o Redzone Boss".
- **FR-017**: A hand-off document in the spec folder MUST give the founder, for each email, the subject to type and the file whose content to paste, and where in the panel (Authentication → Emails → Templates); plus the panel checks of FR-006 and FR-021 and the order of FR-025. Pasting and switching are the founder's.
- **FR-018**: After the confirmation link, a player in the same browser MUST arrive in the game signed in; a player in another browser MUST land on the sign-in screen with a Portuguese note that the email is confirmed. The plan picks how (for example, sending the link through the existing code exchange). The quickstart MUST run both on the local stack.
- **FR-019**: "Esqueci a senha" MUST work end to end on the local stack: the request, the Portuguese email, the link, the new password, the arrival in the game. The quickstart records it.

**Social login**

- **FR-020**: The sign-in and sign-up pages MUST show a provider button only when the provider's flag is on and Supabase lists it as connected (the existing rule of `readOAuthProviders`). A page-level test MUST cover: flags off → no button and no divider; on and connected → the button; on and not connected → none. The test MUST be shown to fail when the flag check is removed.
- **FR-021**: The hand-off MUST ask the founder to check the `auth_google` and `auth_apple` flags in production's `/admin/flags`. No code changes a flag.

**The site's main button and launch text**

- **FR-022**: While the game is open, the game button ("Jogar", or "Continuar" with a session) MUST be the primary (red) button in the site header and in the top section, and the newsletter button MUST be the secondary one. Its place and its look at each width follow the artboard. With the game closed, both places stay as today.
- **FR-023**: The launch text (FAQ, labels, notes on the home) MUST NOT change in this issue. The draft under Assumptions is marked PENDING FOUNDER.
- **FR-024**: The newsletter's list, form and storage and the privacy policy MUST NOT change. The privacy-policy line that CAPTCHA would need is drafted in the hand-off, PENDING FOUNDER.

**CAPTCHA, prepared and off**

- **FR-025**: CAPTCHA MUST be wired so that the sign-up, sign-in and forgot-password forms send a Turnstile token when a public site key is set, and show nothing new when none is set. The hand-off MUST state the order: the site key in the site's settings first, then CAPTCHA on in the Supabase panel with the secret. The widget's place follows the artboard. The widget's messages are Portuguese and come from the dictionary of FR-011.

**Tests**

- **FR-026**: Every changed behaviour ships with a test that fails without it (constitution II): the career limits (server, on the test database), the error mapping by code, the screen language walk, the page-level provider test, the site buttons, the email templates, and the CAPTCHA token on or off.

### Key Entities

- **Account**: a Supabase user and its `public.users` row. It cannot sign in before its email is confirmed.
- **Career**: one player's league; copies the base schedule, the team stats and every base player when it starts. Ended careers keep their rows.
- **Career limit**: two counts over the careers' creation time: per account (24 hours) and game-wide (1 hour). Admins are exempt.
- **Account copy**: the Portuguese dictionary of the account screens.
- **Auth error code**: Supabase's `code` on an error, mapped to one dictionary text.
- **Account email**: one of the four Supabase templates, with its subject.
- **Founder hand-off**: the paste-ready emails, the panel checks, the CAPTCHA order and the drafts waiting for the founder.

## Measurement _(mandatory)_

- **New events**:
  - `career_limit_reached` (server, through `captureServerEvent` in `chooseTeam`): `{ scope: 'account' | 'game' }`. Sent when a pick is refused by FR-002 or FR-003. It tells the owner whether real players meet the limit or a script does.
  - `auth_error_shown` (browser, through `trackEvent`): `{ screen: 'login' | 'signup' | 'forgot_password' | 'reset_password', code: string }`, with the mapped code (`invalid_credentials`, `over_request_rate_limit`, `local_validation`, `unknown`…), never the email. It is a browser event because the sign-up and sign-in calls go from the browser to Supabase and no server of the site sees them.
- **Reused event**: the site's game button sends the existing `link_clicked` (through `WrapperLink` or the same call), with `link_text` "Jogar"/"Continuar" and the place in `link_target` or `from_page`, as the plan settles.
- **Charts** (in "Redzone · Aquisição", `acquisitionDashboard.ts`):
  - "Erros nas telas de conta, por código": trends of `auth_error_shown`, broken down by `code`.
  - "Carreiras barradas pelo limite": trends of `career_limit_reached`, broken down by `scope`.
  - The existing "Links do site mais clicados" shows the game button's clicks; the existing "Da conta à segunda semana" funnel shows whether the Portuguese screens change how many accounts reach a franchise.
- **Catalog**: both new events get their entries in `eventProperties.ts` and `eventCatalog.ts`; `catalogCoverage.test.ts` passes because both are on a chart.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`.
- **Not measured here**: sign-ups refused by Supabase's own limit never reach the site's server; the browser event sees them as `over_request_rate_limit` only on the visitor's own screen. The funnel from first visit to account belongs to RED-130.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: On the local stack, a script signing up accounts from one address is refused after the configured limit, and 0 accounts are created past it.
- **SC-002**: In the server test, the 6th career of one account in 24 hours and the 201st career of the game in an hour are refused, with 0 rows written for them; an admin is never refused.
- **SC-003**: The rows and the space of a new account and of a new career are written down, with the cost per 1,000 accounts and per 1,000 careers.
- **SC-004**: The language test finds 0 visible strings outside the dictionary on the four account screens in all their states, and fails when one English string is put back.
- **SC-005**: For each Supabase code in FR-013, the screen shows its Portuguese text; for an unknown code, the general one. 0 Supabase messages reach the screen.
- **SC-006**: The four rendered emails contain no English sentence, and `authEmails.test.ts` passes with the Portuguese subjects in `config.toml`.
- **SC-007**: On the local stack, the confirmation email and the reset email arrive in Portuguese and both links reach the game, recorded in the quickstart.
- **SC-008**: The page-level provider test passes, and fails when the flag check is removed.
- **SC-009**: With the game open, the header and the top section show the game button as the primary one, at the widths the artboard draws.
- **SC-010**: With no CAPTCHA site key, the three forms render and send exactly as before.

## Assumptions

- **Player notes**: the spec has no `**Player notes**: none` line on purpose. Players see the change (the account screens and the emails in Portuguese), so the title shows in the game's "What's new".
- **Home highlight**: none. Any launch headline waits for the founder.
- **The game screens stay English.** The username screen, the franchise screen, the Central and the game header's theme menu are out of scope (Clarifications). A Portuguese player still meets English after signing in; turning the game Portuguese is a separate issue for the owner to open.
- **Pasting and switching are the founder's.** The production emails change only when pasted; CAPTCHA only when the founder adds the keys; the Google button only when the founder connects Google and switches its flag. Nothing in this issue reaches the production project (constitution V).
- **Not verified and left to the founder**: the production per-IP limits and email cap, whether CAPTCHA is already on in the panel, the Resend plan's limits and the domain's SPF/DKIM, and the production state of `auth_google`. The hand-off lists them.
- **Team switches** that leave ended careers behind are covered by the career limit and counted by the cleanup plan; changing what ending a career keeps is not in scope.
- **The `/play` page description** (`app/play/layout.tsx` metadata, in English) is not visible on screen and `/play` is not indexed; it is not changed.
- **Launch text draft, PENDING FOUNDER** (not built; for the founder and Marketing and Comunidade to approve):
  - Top section secondary button: "RECEBER NOVIDADES" instead of "ENTRAR NA LISTA".
  - FAQ "Quando o jogo será lançado?" becomes "O jogo já está aberto?" — "Sim. O Redzone Boss está em teste aberto: crie sua conta e jogue no navegador. O jogo ainda está sendo ajustado, e o seu retorno ajuda a decidir o que vem depois."
  - FAQ "O jogo vai estar em português?" — "O cadastro e a entrada já estão em português. As telas do jogo ainda estão em inglês e vão ganhar português."
  - FAQ "Vai ser gratuito?" — "Durante o teste aberto, jogar não custa nada. O modelo de preço depois do teste ainda está sendo definido."
  - Preview note: "Tela do Modo Carreira. O jogo está em teste aberto e pode mudar."
  - Privacy policy, for CAPTCHA: "Proteção contra abuso: ao criar a conta, entrar ou pedir uma nova senha, o Cloudflare Turnstile confere se quem envia o formulário é uma pessoa. Ele recebe o endereço IP e dados do navegador." And the sentence about the invite list ("Enquanto o jogo não abre ao público…") rewritten for an open game.
