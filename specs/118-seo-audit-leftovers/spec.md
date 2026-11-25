# Feature Specification: The SEO Audit's Leftovers

**Linear**: RED-118 (https://linear.app/redzonegame/issue/RED-118/site-sobras-da-auditoria-de-seo)

**Feature Branch**: `lpansarini/red-118-site-sobras-da-auditoria-de-seo`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "RED-118: Site: sobras da auditoria de SEO. The RED-55 audit
(`specs/055-site-seo/audit.md`) left three items for a later issue: the keywords meta, the
temporary www redirect, and the indexing of `/play` once the game opens."

## Original Issue

**RED-118: Site: sobras da auditoria de SEO**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · created
2026-11-25 · no comments.

> ## Contexto
>
> A auditoria da RED-55 (`specs/055-site-seo/audit.md`) deixou três itens para uma issue depois: o `<meta keywords>` (que cita a NFL e o Google ignora), o redirect do www que é temporário, e a indexação de `/play` quando o jogo abrir.
>
> ## Escopo
>
> - Tirar o `<meta keywords>` do site.
> - Quando o jogo abrir para todos, tirar o `Disallow: /play` do robots e marcar as páginas do jogo como noindex.
> - O redirect do www para 308 é configuração da Vercel (Domains), não código: fica como passo do dono no quickstart.
>
> ## Pronto quando
>
> - O site não tem mais `<meta keywords>`, e o robots e o noindex de `/play` seguem a flag do jogo, com teste.

## Clarifications

### Session 2026-11-25

- Q: Do the account screens stay noindex once the game is open? → A: Yes, like the rest of `/play` (owner accepted the proposed default).
- Q: Does `robots.txt` follow the flag both ways? → A: Yes, `Disallow: /play` comes back during maintenance (owner accepted the proposed default).

## Design source

No screen change. The three items are findings 24 (keywords meta), 19 (www redirect) and 21
(`/play` blocked and linked) of the RED-55 audit, `specs/055-site-seo/audit.md`, each marked "later
issue" there.

What the code does today:

- The site layout (`app/(site)/layout.tsx`) sets a keywords list that includes "NFL simulation".
- `app/robots.ts` always answers `Disallow: /play` and `Disallow: /api/`, whatever the game's flag.
- The game layout (`app/play/layout.tsx`) already marks every page under `/play` as
  `noindex, nofollow`, and no game page overrides it. The maintenance page (spec 091) is
  `noindex, nofollow` and answers 503.
- With the `game` flag on, the site's game button links to `/play` from the home page. A crawler
  that follows that link is stopped by `Disallow: /play`, never reads the noindex, and may still
  list the bare `/play` address from the link (audit finding 21).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Search engines keep the game out of the results once it opens (Priority: P1)

The owner turns the game on for everyone. The home page now links to `/play`. A search engine
follows the link, is allowed to fetch the game's pages, reads that they must not be indexed, and
keeps them out of its results. Searchers find the site's public pages, never a bare game address
with no title or snippet.

**Why this priority**: it is the only item that changes what search engines store, and it matters
the day the game opens to the public.

**Independent Test**: with the flag on, read `robots.txt` and fetch a game address; with the flag
off, read `robots.txt` again.

**Acceptance Scenarios**:

1. **Given** the `game` flag is on, **When** a crawler reads `robots.txt`, **Then** `/play` is not
   disallowed, `/api/` still is, and the sitemap line is there.
2. **Given** the `game` flag is off, **When** a crawler reads `robots.txt`, **Then** it holds
   `Disallow: /play`, as today.
3. **Given** the `game` flag is on, **When** a crawler fetches any page under `/play`, the account
   screens included, **Then** the response tells it not to index the page, in a form it reads
   without running scripts.
4. **Given** the owner turns the flag on or off, **When** a crawler reads `robots.txt` afterwards,
   **Then** it gets the new rules without a deploy.

---

### User Story 2 - The site's head no longer names the NFL (Priority: P2)

Anyone reading the site's HTML, a crawler included, finds no keywords meta. The page loses nothing
that search engines use, and one more trace of the NFL trademark leaves the site.

**Why this priority**: Google ignores the tag, so the gain is the trademark cleanup, not ranking.

**Independent Test**: fetch the home page and every site page in the sitemap, and look for a
keywords meta.

**Acceptance Scenarios**:

1. **Given** any page of the site, **When** its HTML is read, **Then** it has no
   `<meta name="keywords">`.
2. **Given** the home page, **When** its head is read, **Then** the title, description, canonical,
   robots rules, verification tag and structured data are the same as before.

---

### User Story 3 - The www address redirects for good (Priority: P3)

Someone opens `www.redzoneboss.com`. They land on `redzoneboss.com` through a permanent redirect,
so search engines move any signal from the www address to the main one.

**Why this priority**: the site is young and the www address has almost no links; the change is a
setting the owner makes once.

**Independent Test**: request `https://www.redzoneboss.com/` and `http://www.redzoneboss.com/` and
read every hop's status.

**Acceptance Scenarios**:

1. **Given** the owner has followed the quickstart step, **When** anyone requests
   `https://www.redzoneboss.com/`, **Then** it answers 308 to `https://redzoneboss.com/`.
2. **Given** the same, **When** anyone requests `http://www.redzoneboss.com/`, **Then** every hop
   to `https://redzoneboss.com/` is permanent (308 or 301).

---

### Edge Cases

- The flag cannot be read when `robots.txt` is asked for: the answer follows the game's last known
  state, and a game never read counts as closed, so `/play` stays disallowed.
- The owner closes the game again for maintenance: `robots.txt` puts `Disallow: /play` back, and
  the game answers the 503 maintenance page, which is also noindex.
- Search engines keep `robots.txt` for up to a day, so a flip shorter than that may never reach
  them. That is expected.
- An invited player while the game is closed: nothing changes for them; the rules follow the
  public flag, not who is signed in.
- `/admin` and `/maintenance` keep their own noindex and are not touched.
- The sitemap never lists a game address, open or closed.

## Requirements _(mandatory)_

### Functional Requirements

**Keywords meta**

- **FR-001**: Pages of the site and the game MUST NOT carry a keywords meta.
- **FR-002**: The rest of the site's head (title, description, canonical, robots, verification tag,
  Open Graph, structured data) MUST stay as it is.

**Crawling of `/play`**

- **FR-003**: While the `game` flag is on, `robots.txt` MUST NOT disallow `/play`.
- **FR-004**: While the `game` flag is off, `robots.txt` MUST disallow `/play`, as today.
- **FR-005**: `robots.txt` MUST always disallow `/api/`, allow the rest, and point to the sitemap.
- **FR-006**: `robots.txt` MUST read the same flag the game and the site's game button read, with
  the same short cache and the same fallback when the flag cannot be read (closed when never read).
  A flag change MUST reach `robots.txt` without a deploy.
- **FR-007**: Every response under `/play` MUST tell crawlers not to index the page, in a form they
  read without running scripts, whether the game is open or closed. The account screens (`/play/login`, `/play/signup`, forgot and reset password) stay noindex like the rest of `/play`.
- **FR-008**: The robots rules MUST follow the flag both ways: turning the game off again puts
  `Disallow: /play` back. `robots.txt` follows the flag both ways: `Disallow: /play` comes back while the game is in maintenance.
- **FR-009**: The sitemap MUST keep listing only the site's public pages, never a game address.

**www redirect**

- **FR-010**: The quickstart MUST hold the owner's step to make the www redirect permanent in the
  hosting's domain settings, and the commands that check it. No code changes for it.

**What stays**

- **FR-011**: The game, the site and the maintenance page MUST look and behave as today; only the
  head and `robots.txt` change.
- **FR-012**: Tests, type check, lint and format check MUST pass, with no test assertion loosened.

## Measurement _(mandatory)_

No new event and no dashboard change. Crawlers do not run the site's analytics, so PostHog cannot
see what this changes. The measure is Google Search Console's page indexing report, which the owner
already reads weekly (audit's "Monitoring after deploy"): once the game opens, `/play` addresses
show as "Excluded by noindex" and none as "Indexed, though blocked by robots.txt".

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: On the live site, no page's HTML holds a keywords meta.
- **SC-002**: With the flag on, the live `robots.txt` has no `Disallow: /play` line; with the flag
  off, it has one. Both states are proven by tests.
- **SC-003**: With the flag on, every `/play` address fetched without running scripts carries a
  noindex signal.
- **SC-004**: Four weeks after the game opens to everyone, Search Console lists 0 `/play` addresses
  as indexed or as "Indexed, though blocked by robots.txt".
- **SC-005**: After the owner's step, `https://www.redzoneboss.com/` answers 308 to the apex, and no
  hop from `http://www.redzoneboss.com/` is temporary.
- **SC-006**: The home page's Lighthouse SEO score does not drop.

## Assumptions

- "Open to everyone" means the `game` row of `feature_flags` is on. Invited players and admins
  playing while it is off do not open the game to crawlers.
- The game pages are already noindex through the game layout; this feature keeps that and proves it
  with a test, rather than adding a second mechanism. If the noindex is not readable without
  scripts on some `/play` response, the plan picks the form that is (a head tag or a response
  header).
- The www redirect is a setting in the hosting's Domains page, done by the owner after the merge;
  its result is checked with `curl`, not with a test.
- The RED-55 audit file stays as written; this spec is the record of findings 19, 21 and 24.
- The game's English title and description in its layout are out of scope.
