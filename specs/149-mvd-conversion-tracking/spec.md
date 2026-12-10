# Feature Specification: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

**Linear**: RED-149 (https://linear.app/redzonegame/issue/RED-149/avisar-ao-mamae-virei-dev-os-cadastros-que-vieram-da-ficha-do-redzone)

**Feature Branch**: `lpansarini/red-149-avisar-ao-mamae-virei-dev-os-cadastros`

**Created**: 2026-12-07

**Status**: Draft

**Player notes**: none

**Input**: User description: "RED-149: Avisar ao mamãe virei dev os cadastros que vieram da ficha do Redzone Boss. A click on 'Visitar' in the listing opens the site with `mvd_cid` in the address. The site must keep that id and, when the person finishes creating a game account, tell Hermes (the panel) about a `cadastro` conversion, with the public snippet key from the panel. Nobody who did not come from mamãe virei dev triggers anything outward."

## Original Issue

**RED-149: Avisar ao mamãe virei dev os cadastros que vieram da ficha do Redzone Boss**

Project: none · Milestone: none · Labels: Feature · no comments.

> O Redzone Boss tem uma ficha no mamãe virei dev (painel Hermes). Cada clique em "Visitar" na ficha abre o nosso site com `mvd_cid` na URL, junto com as UTMs. Para o Hermes contar a conversão no funil e no link de campanha, o site precisa guardar esse `mvd_cid` e avisar quando a pessoa se cadastra.
>
> **Instruções do painel (Avisar conversões, Snippet JS)**
>
> Chave do snippet: `pk_sSK4bDsXuwujcqM4khXZKdDX`. É pública: vai no código do site e só serve para avisar conversão de um clique que veio de lá. Não abre nada do painel. Se houver abuso, trocamos a chave no painel.
>
> 1. Em todas as páginas (ou pelo menos na de entrada), para guardar o `mvd_cid` de quem chegou pelo mamãe virei dev:
>
> ```html
> <script
>   src="https://mamaevireidev.com.br/conv.js"
>   data-k="pk_sSK4bDsXuwujcqM4khXZKdDX"
>   async
> ></script>
> ```
>
> 2. Na página de cadastro confirmado, a mesma linha com `data-evento`, que avisa a conversão. O evento pode ser trocado (ex.: `compra`) e `data-valor` manda o valor em reais.
>
> ```html
> <script
>   src="https://mamaevireidev.com.br/conv.js"
>   data-k="pk_sSK4bDsXuwujcqM4khXZKdDX"
>   data-evento="cadastro"
>   async
> ></script>
> ```
>
> A mesma conversão (cid + evento) só conta uma vez. O painel também oferece a opção "Servidor", para avisar pelo backend em vez do snippet.
>
> **O que se espera**
>
> - Quem chega ao site ou ao jogo com `mvd_cid` tem o id guardado.
> - Quando essa pessoa termina o cadastro de uma conta do jogo, o Hermes recebe a conversão `cadastro`.
> - Quem não veio do mamãe virei dev não dispara nada para fora.
> - O jogo não tem compra hoje, então só o evento `cadastro` entra.

## Clarifications

### Session 2026-12-07

- Q: Snippet or the panel's "Servidor" option? → A: The snippet, now (owner, 2026-12-07). The server option has no documentation of its call (address, authentication, payload), so it can be a later issue once the panel's documentation is at hand.
- Q: Load `conv.js` on every page, or only when needed? → A: Only when needed (owner, 2026-12-07). Step 1 loads it only on a visit whose address carries a valid `mvd_cid`; step 2 loads it only for a new account that has a kept id. A visitor who did not come from mamãe virei dev triggers nothing outward.
- Q: What does the privacy policy say, and does the feature ship before the owner approves that text? → A: This issue adds a short paragraph to the policy (the new recipient, the kept id, what is sent and when) and bumps `PRIVACY_UPDATED_AT`; the owner approves the wording in the pull request (owner, 2026-12-07). The feature is off wherever `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` is unset, so the code can merge before the owner sets the key in the real environment, as spec 130 holds `ACCOUNT_ORIGIN_ENABLED` off until its policy text is approved.

## Design source

None. Nothing the player sees changes: the work is a third-party script tag, added and removed by code, and one paragraph in the privacy policy text. No artboard on the "Redzone Boss Admin" canvas is needed, because no screen, control or copy a player interacts with is added or redesigned.

## Findings in the code

Read in the worktree on 2026-12-07.

**How a visit is kept today**

- The root layout (`packages/website/app/layout.tsx`) holds only the font and the theme. It has no analytics and no scripts. Each area adds its own: `app/(site)/layout.tsx` mounts `CampaignCapture` (the waiting list's campaign, in `sessionStorage`) and `AccountOriginCapture` (the first visit's UTMs, in the `rzb_origin` cookie, 30 days); `app/ranking`, `app/card` and `app/group` mount `AccountOriginCapture` too; the game's `PlayerGameShell` mounts it with `forget` once a player is signed in.
- `AccountOriginCapture` is a client component that reads `window.location.search` in an effect. `ACCOUNT_ORIGIN_ENABLED` (`lib/campaign/accountOriginSwitch.ts`) is `false`, held off until the privacy policy covers it. It also honours Global Privacy Control: with `navigator.globalPrivacyControl === true` it deletes what it kept. This is the pattern to follow, but the `mvd_cid` is not an UTM and does not ride on `rzb_origin`: that switch is off, and mixing the id into it would tie this feature to spec 130's policy decision.
- The `account_created` event is sent in `game/server/session/verifyPlayer.ts`, once, by the request that sets `users.signup_counted_at` (`countNewAccount`). That is the moment the server first sees a new account, for email and for providers. It is a server render, so it cannot load a script by itself.

**Where an account is finished**

- Email: `game/lib/auth.tsx` calls `supabase.auth.signUp` with `emailRedirectTo` set to `gamePaths.authConfirm`. The link opens `app/play/auth/confirm/route.ts`, which calls `completeEmailConfirmation` and redirects to `/play`, to a valid `returnUrl`, or to the login with `emailConfirmed=1` when the code cannot become a session (another browser holds the PKCE verifier).
- Providers: `app/play/auth/callback/route.ts` calls `completeOAuthSignIn`, which redirects to `/play` or a valid `returnUrl`.
- So there is no "sign-up confirmed" page. Both ends are a route that redirects. The first page a new player renders is whatever the redirect chain ends on: `/play` itself only redirects (`app/play/page.tsx`: to `/play/username` when the username is not chosen, to `/play/franchise` with no career, else to the dashboard), so the request that counts the account can be a redirect that renders nothing. With a `returnUrl` it can be a real page. The conversion therefore cannot hang on "the request that counted the account". It hangs on "the account was counted recently, and this page renders in the game".
- `/play` redirects to `/play/login` for a visitor without a session, and the redirect drops the query string. A visitor who opens `/play?mvd_cid=...` loses the id before any script sees it. A closed game rewrites to `/maintenance` (`proxy.ts`), which keeps the address, and that page sits outside the game's layout.

**What `conv.js` does** (fetched and read on 2026-12-07, 824 bytes; the panel does not publish it, so this is observed behaviour, not a contract)

- It reads its own tag through `document.currentScript`, so it must run as a real script element.
- When the page address has `mvd_cid` of 16 letters or digits, it saves it in `localStorage` (`mvd_cid`) and in a cookie (`mvd_cid`, `Path=/`, 30 days, `SameSite=Lax`).
- When the tag has `data-evento` and `data-k`, it takes the id from the address, then `localStorage`, then the cookie. With no id it does nothing. With one, it sends a no-cors `GET` to `https://mamaevireidev.com.br/api/conv` with `k`, `cid`, `evento`, `valor` (`0` when absent) and `via=js`.
- The id is therefore kept by the script itself. We do not write our own copy.

**What is absent**

- No `Content-Security-Policy` header, no `next/script`, and no third-party script in `packages/website` except Google Analytics and Tag Manager (`app/(site)/layout.tsx`, `@next/third-parties`, production only and only when their ids are set). `next.config.ts` and `vercel.json` set no header besides the noindex headers of `/play` (`lib/playNoindexHeaders.ts`). Nothing blocks `mamaevireidev.com.br`.
- No `mvd`, `mamaevireidev` or `Hermes` anywhere in the repository.
- Next's `<Script>` loads a given `src` once per page session. A second tag with the same `src`, with `data-evento`, would not run after the first one did. This matters: see FR-006.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The id of someone who arrives from the listing is kept (Priority: P1)

A person clicks "Visitar" in the Redzone Boss listing at mamãe virei dev. The site opens with `mvd_cid` and the UTMs in the address. Whatever page it is, the site, the ranking, a card, or the game's entry, the id is kept for 30 days.

**Why this priority**: without the kept id there is nothing to report later. A person rarely signs up on the first page.

**Independent Test**: with the key set, open a page with a valid `mvd_cid`, and check that the snippet tag without `data-evento` is added and that the id is in the cookie and in `localStorage`. Open the same page without it and check that nothing is added.

**Acceptance Scenarios**:

1. **Given** the key is set and the browser does not ask not to be tracked, **When** a visitor opens `/?mvd_cid=AbCd1234EfGh5678&utm_source=mvd`, **Then** the snippet is loaded without `data-evento`, and afterwards the id is kept.
2. **Given** the same visitor, **When** they open `/play?mvd_cid=AbCd1234EfGh5678` without a session, **Then** they land on the login and the id is still kept (the entry's redirect does not drop it).
3. **Given** a visit with `mvd_cid=abc` (not 16 letters or digits) or with no `mvd_cid`, **When** the page opens, **Then** no script is added and no request goes to `mamaevireidev.com.br`.
4. **Given** the game is closed and the visitor is sent to the maintenance page, **When** the address had a valid `mvd_cid`, **Then** the id is kept all the same.

---

### User Story 2 - A new game account from that person is reported as `cadastro` (Priority: P1)

The same person later creates a game account, by email or with Google, Apple or Discord. Once the account is finished and the person is in the game, mamãe virei dev receives a `cadastro` conversion for their id, once.

**Why this priority**: it is the reason for the issue. The Hermes funnel and the campaign link count nothing without it.

**Independent Test**: with a kept id and a new account counted a minute ago, render the game's shell and check that the snippet is added with `data-evento="cadastro"`. With an account counted days ago, or with no kept id, check that nothing is added.

**Acceptance Scenarios**:

1. **Given** a kept id and an email sign-up, **When** the person opens the confirmation link and lands in the game, **Then** the snippet with `data-evento="cadastro"` runs on the first game page they see, and the kept id is removed afterwards.
2. **Given** a kept id and a sign-up with Google, Apple or Discord, **When** the person lands in the game, **Then** the same happens.
3. **Given** the snippet without `data-evento` already ran in this page session (the person arrived at `/play/signup` with the id, and the sign-up finished without a full page load), **When** the conversion is due, **Then** the conversion still runs.
4. **Given** a person who already had an account and signs in, **When** they land in the game, **Then** nothing is sent, whatever id was kept.
5. **Given** a new account and no kept id, **When** the person lands in the game, **Then** nothing is sent and no request goes to `mamaevireidev.com.br`.
6. **Given** the conversion was sent and the id removed, **When** the person navigates on, **Then** no second conversion is sent.

---

### User Story 3 - Everyone else, and everyone who opted out, is left alone (Priority: P2)

A visitor who did not come from mamãe virei dev, a browser that sends Global Privacy Control, and an environment without the key send nothing to `mamaevireidev.com.br`, load nothing from it and keep nothing from it.

**Why this priority**: it is a promise in the issue and a privacy point; it does not add a number to Hermes.

**Independent Test**: unset the key, then open a page with a valid id and check that nothing is added; set the key, set `navigator.globalPrivacyControl`, open the same page and check the same.

**Acceptance Scenarios**:

1. **Given** `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` is unset (local development, tests, `yarn ci:local`), **When** any page opens, **Then** nothing is added, read or removed.
2. **Given** the browser sends Global Privacy Control, **When** a page with a valid id opens, **Then** nothing is added, and an id kept before is removed.
3. **Given** the visitor blocks `conv.js` (an ad blocker, no network), **When** the conversion is due, **Then** the player sees nothing different and nothing waits on the script.

---

### User Story 4 - The owner can reconcile the conversions with Hermes (Priority: P3)

The owner sees, next to the accounts created each day, how many conversions the browser actually sent, to find a gap between Redzone's accounts and Hermes' count (a blocker, a sign-up on another device).

**Why this priority**: Hermes is the system of record for the funnel; this only explains a gap.

**Independent Test**: after a conversion is sent, `mvd_conversion_sent` appears in PostHog and on the acquisition chart.

**Acceptance Scenarios**:

1. **Given** the snippet with `data-evento` finished loading, **When** the page is in the browser, **Then** one `mvd_conversion_sent` event is sent, with no id and no email.

---

### Edge Cases

- A person opens the listing's link on their phone and confirms the email on their laptop. The laptop has no kept id, so no conversion goes out. Known limit of the snippet; the "Servidor" option would be the fix (first question).
- A person who already had an account clicks the listing's link within a day of their own sign-up. The page counts as new by the window and a conversion goes out. Rare, accepted (Assumptions).
- The same person signs up twice with the same browser. The id is removed after the first conversion, so the second sends nothing; if it were kept, Hermes counts one conversion per id and event anyway.
- `mvd_cid` appears twice, or with other characters (`<`, spaces, over 16 characters). Only an exact match of 16 letters or digits counts; anything else is ignored.
- The address also carries the Supabase `code`, `returnUrl` or the UTMs. The id is read from the address alone; the rest is not touched.
- `localStorage` or cookies are blocked. The script's own `try` blocks swallow it; the id is not kept and no conversion goes out. Nothing breaks.
- The page is rendered on the server with no `window`. Nothing is read until an effect runs in the browser.
- `/admin` pages load the root layout too. A valid id in an admin's address is kept like any other; no conversion fires, because it is only due for a new account.

## Requirements _(mandatory)_

### Functional Requirements

**The switch and the key**

- **FR-001**: The key is read from `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN`. It is public by design, but it lives in the environment, not in the code, so a local run, a test and `yarn ci:local` send nothing. With the variable unset or empty, no code of this feature adds a script, reads a cookie, removes one or sends an event. `.env.example` lists the variable with an empty value.
- **FR-002**: The script address is `https://mamaevireidev.com.br/conv.js`. It is one constant, in one file, with the key.

**Keeping the id**

- **FR-003**: A page of the site, the ranking, the cards, the groups' pages, the maintenance page or the game that opens with a valid `mvd_cid` in its address loads the snippet **without** `data-evento`, with `data-k` set to the key, so that the script keeps the id (its `localStorage` and cookie, 30 days). A valid id is exactly 16 letters or digits. One mount point in the root layout covers every area (`packages/website/app/layout.tsx`).
- **FR-004**: The game's entry keeps the id. `/play`'s redirects, for a visitor who has no session, a player who has no username or franchise, or a closed game, carry `mvd_cid` to where they land. Only a valid id is carried; no other query value is added. A deeper game address (`/play/roster?mvd_cid=…`) opened without a session loses the id; carrying it there is left to a later issue (owner, 2026-12-08).
- **FR-005**: With no valid id in the address, FR-003 adds nothing. The site never loads `conv.js` on a visit just because it is a visit.

**Reporting the conversion**

- **FR-006**: When the account the player is signed in with was counted as new in the last 24 hours (`users.signup_counted_at`, set by `countNewAccount`) and an id is kept, the first page the player renders in the game loads the snippet **with** `data-evento="cadastro"` and no `data-valor`. The conversion runs even when the snippet without `data-evento` already ran in the same page session: the tag is a fresh script element, not one Next's `<Script>` skips because of its `src`.
- **FR-007**: The window is measured from `signup_counted_at`, and the request that sets it counts as "now", so a player whose first rendered page comes straight from the confirmation link (a `returnUrl`) is covered, as well as one who passes through `/play`'s redirects first.
- **FR-008**: Only `cadastro` is sent. No other event name and no `data-valor`. The game has no purchase.
- **FR-009**: The conversion is due only for a new account, not for a sign-in of an older one, and not for the waiting list (`newsletter_signup`, `app/api/signup`), which is not a game account.
- **FR-010**: When the snippet with `data-evento` has loaded, the kept id is removed (the `mvd_cid` cookie and `localStorage` entry), so that the conversion is sent once from this browser and nothing is read on later pages. If the script did not load, the id stays, and the next game page in the window tries again. Hermes also counts a (cid, event) pair once.
- **FR-011**: A script that fails to load, or is blocked, shows the player nothing, delays nothing and is not retried in a loop.

**Privacy**

- **FR-012**: A browser with `navigator.globalPrivacyControl === true` loads nothing from `mamaevireidev.com.br`, and removes an id it kept before. The same holds for the request header `Sec-GPC: 1` on anything decided on the server.
- **FR-013**: The privacy policy (`components/privacyPolicy/privacySections.ts`) says, in Portuguese and in the policy's tone: that a visitor who comes from mamãe virei dev has the id of that click kept in the browser for 30 days; that the id and the event "cadastro" are sent to mamãe virei dev when an account is finished; that nothing is sent otherwise; and it names mamãe virei dev among the services that receive data (section "Com quem compartilhamos"). `PRIVACY_UPDATED_AT` is bumped. The wording is approved by the owner in the pull request (third question).

**Tests**

- **FR-014**: Browser tests cover: the tag added with the key and a valid id and its attributes; nothing added with no key, no id, an invalid id, or Global Privacy Control; the id removed with Global Privacy Control. Server tests cover the window (a new account, a day-old account, an old account) and the `/play` entry's redirects carrying a valid id and only a valid id. A test of the conversion shows that it adds the tag with `data-evento="cadastro"` when the plain tag is already in the page, and that it fails if the tag is added without `data-evento`.

**Measurement**

- **FR-015**: `mvd_conversion_sent` is a browser event (no properties) sent through `trackEvent` once the conversion script has loaded, with its entries in `eventCatalog.ts` and `eventProperties.ts`, and a chart on the acquisition dashboard (see Measurement).

### Key Entities

- **Kept id**: the `mvd_cid` of the listing's click, held by `conv.js` in the browser's `localStorage` and cookie for 30 days. Not stored in our database. Never sent to PostHog by this feature.
- **Snippet key**: the public key `pk_sSK4bDsXuwujcqM4khXZKdDX`, set as `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN` in the real environment by the owner. It only lets a click that came from mamãe virei dev be reported; changing it is done in the panel.
- **New account window**: the 24 hours after `users.signup_counted_at`, in which a page in the game may report the conversion.

## Measurement _(mandatory)_

- **Event**: `mvd_conversion_sent`, `source: 'browser'`, no properties. It is sent when `conv.js` with `data-evento="cadastro"` finishes loading. It is a browser event because only the browser knows the script ran; a server event would say a conversion was due, not that it went out. The constitution wants funnel events sent by the server, so a blocked browser cannot drop them: the server-side count of the same moment already exists, `account_created`, and the difference between the two is exactly what the owner wants to see (a blocker, a sign-up on another device).
- **Chart**: on `Redzone · Aquisição` (`dashboards/acquisitionDashboard.ts`), a chart `mvd_conversions_sent`, "Cadastros avisados ao mamãe virei dev", trends, daily: `mvd_conversion_sent` next to `account_created`. The count of Hermes itself is read in its panel.
- **Why not the id or the UTMs in PostHog**: the id is an opaque click number that only Hermes can read; PostHog gains nothing from it. `$pageview` already carries `utm_source` and the full address, so the visits that came from the listing are already countable there. `account_created`'s UTMs stay off with `ACCOUNT_ORIGIN_ENABLED`, and this feature does not touch that.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, because the chart changed.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the running app with a test key and a valid `mvd_cid`, opening `/`, `/ranking` and `/play` (with and without a session) each ends with the id kept (cookie and `localStorage` `mvd_cid`); opening them without the id sends no request to `mamaevireidev.com.br`.
- **SC-002**: With a kept id, a new email account and a new provider account each send exactly one request to `mamaevireidev.com.br/api/conv` with `evento=cadastro`, `via=js` and the key, from their first game page, and none afterwards.
- **SC-003**: A sign-in of an account counted more than 24 hours ago, and a new account with no kept id, each send no request to `mamaevireidev.com.br`.
- **SC-004**: With no `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN`, or with Global Privacy Control, 100% of the cases above send no request and add no script; `yarn test`, `yarn typecheck` and `yarn lint` pass with the key unset.
- **SC-005**: In Hermes, a click on "Visitar" followed by a sign-up in the same browser shows one conversion `cadastro` for that click in the funnel and the campaign link (checked by the owner after the key is set in the real environment).

## Assumptions

- **Player notes**: none. The header says so; the game's "What's new" leaves the feature out. There is no Home highlight line.
- **Design source**: none, as above.
- **The conversion moment** is "the first game page a new player renders", not the confirmation link itself, because the link is a redirect and renders nothing. It is the moment the player has really entered, whichever way they signed up.
- **The window is 24 hours**, from `signup_counted_at`. It is a number in one constant; the owner can change it. It is long enough for a person who confirms their email the next morning, and short enough that an older account does not report.
- **The panel's snippet is the contract.** `conv.js` is read as it is today (Findings). If it changes how it keeps the id (the cookie and `localStorage` names), the "is an id kept" check changes with it; that is a plan-level detail, not a requirement.
- **The "Visitar" address** is not given in the issue. It may be `/`, a page of the site or `/play`; FR-003 and FR-004 cover all of them; a deeper game address is out of scope (FR-004).
- **Only the game's account counts** as a `cadastro` (the issue's own line). The waiting list does not.
- **No server option now**, no `valor`, no other event, no change to `rzb_origin` or to `ACCOUNT_ORIGIN_ENABLED` (first question).
- **The owner sets `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN`** in the real environment, after approving the policy text. Until then the merged code does nothing.
- **A page session** is one document load: a full load starts a new one.
