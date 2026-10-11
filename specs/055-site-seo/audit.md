# SEO audit: redzoneboss.com (live, 2026-10-10)

Audit of the live deployment (the code on `origin/main`), run on 2026-10-10 between 17:35 and
17:50 UTC. The RED-55 fixes already committed in this worktree were not deployed yet, so every
"fix here" finding below describes today's live behavior and must be re-checked after the deploy
(T013 locally, T016 live).

## Stage

**Verdict: early/growth stage, pre-launch.** `seo-growth-stage-strategy` Step 0 answered from the
owner's facts and from observation:

- Coverage: one URL (`/`), a landing page; the game under `/jogar` is closed.
- Traffic: none to speak of. The design went live on 2026-10-10, and the domain has no history
  before 2026 (Wayback's first capture is 2026-01-14).
- Tinkering so far: none on SEO; this is the first pass.
- Active concern: none. No drop to diagnose (Step 3 does not apply). The one real indexing fault,
  English served to crawlers, is narrow (one URL, a signal fault), not a site-wide event.
- Success now: newsletter signups from Brazilian NFL fans before launch.

What this means for the work:

- Fix only the technical basics that decide what engines and link previews store the first time.
  These are the language, robots/sitemap, real 404s, canonical, structured data in the HTML and
  the share image. All of it is in RED-55.
- No snippet, CTR or content optimization now. There are no impressions to measure against, and
  one page has nothing to cannibalize or link.
- The share image and the Portuguese preview text matter more than rankings before launch, because
  signups will mostly come from links shared in WhatsApp, Instagram and X, not from search.
- The growth lever comes later: new Portuguese content (guides, devlog, game pages) after launch,
  chosen with `content-opportunity-discovery` once Search Console has query data.

## Method

- **Skills followed**:
  - `site-audit-orchestrator`: Step 0, the routing for a broad audit, and a single synthesized
    output.
  - `seo-growth-stage-strategy`.
  - `technical-seo-audit`: Steps 1 to 4.
  - `indexing-crawl-health-audit`: Steps 2 to 6. Steps 1, 7 and 8 need Search Console, and the
    site has no templates.
  - The other ten skills were skimmed to decide whether they apply (see "Not applicable yet").
    `page-quality-audit` Step 1 (trust signals) was applied, since it costs nothing on one page.
- **Observed** (fetched today and reproducible):
  - `curl` against the live site with several user agents: Googlebot, bingbot, WhatsApp,
    facebookexternalhit, Google-Site-Verification, and a browser with `Accept-Language` pt-BR,
    pt-PT, en-US, es-ES or none, plus the `site-lang=en-US` cookie.
  - Python parsing of the served HTML (head, headings, images, links).
  - Lighthouse 12.8.2 in headless Chrome, with the mobile default and the desktop preset.
  - `dig`, `whois` and the Wayback CDX API.
  - DuckDuckGo and Bing HTML results.
  - Google Search Central pages read today: locale-adaptive pages, FAQPage, site names and
    Organization.
- **Inferred** (engine behavior I could not see):
  - what Google has indexed;
  - how Google treats metadata placed in `<body>`;
  - real-user (field) performance;
  - that `NEXT_PUBLIC_SITE_URL` is set in production. The live URLs read redzoneboss.com while
    the code's default is another domain.
- **Unavailable**:
  - Google Search Console and Bing Webmaster Tools: no index status, queries or crawl stats;
  - keyword and backlink tools;
  - CrUX field data (a new site has none);
  - server logs;
  - Google's Rich Results Test, which needs a browser session and runs after the deploy (T016).
  - The WebSearch tool is not Google, so `site:redzoneboss.com` there is a weak signal. It
    returned nothing.
- **Missing skills** referenced by the pack, and what they would have covered:
  - `change-and-decision-log`: the orchestrator's "log what happened" step. Covered here by the
    spec folder (Clarifications, tasks.md, this file) and the commits.
  - `backlink-profile-audit`: inherited or spam links. Not run (no tool). Wayback shows no use of
    the domain before 2026-01-14.
  - `legal-regulatory-compliance`: the LGPD privacy notice (finding 17) and the NFL marks (finding
    16, already decided).
  - `protected-field-audit`: whether the title and headings still match the body after edits.
    Re-check by hand after T009.
  - `content-freshness-audit` and `verify-primary-source`: nothing to check yet. The only factual
    claims are about the game itself (FAQ: 32 franchises, launch in Portuguese and English).

## Findings

Highest impact first. "Fix here" items get re-checked in T013 (local) and T016 (live).

| #   | Finding                                                                                                                                                                                                                            | Evidence (command or URL and the result)                                                                                                                                                                                                                                                                                                                                                                     | Severity | Status                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Crawlers get the English page. Any request without a `pt` `Accept-Language` gets English, and Googlebot sends none. DuckDuckGo, which draws largely on Bing's index, already stores the English page for `/`.                      | Observed: `curl -A Googlebot https://redzoneboss.com/`, and the same with no header or with `es-ES`, return `<title>Redzone Boss - The Gridiron Strategy Simulator</title>`. Only `pt-*` returns Portuguese. Google's documentation says "the crawler sends HTTP requests without setting `Accept-Language`". DuckDuckGo `site:redzoneboss.com` shows the English title and the English "deep-dive" snippet. | high     | fix here: T008                                                                                                 |
| 2   | Metadata (title, description, robots, Open Graph, the verification tag) is streamed into `<body>` for Googlebot and browsers, so Lighthouse finds no meta description. This blocks SC-005 (SEO ≥ 95).                              | Googlebot UA: `</head>` at byte 1694, `<title>` at 5309 and the description at 5370, both in the body. bingbot, WhatsApp, facebookexternalhit and Google-Site-Verification UAs get them in `<head>`. Lighthouse SEO is 91 on mobile and desktop, failing `meta-description` ("Document does not have a meta description").                                                                                   | high     | fix here: T009. Static metadata should prerender into `<head>`; verify with a Googlebot UA and Lighthouse.     |
| 3   | One URL serves two languages, chosen by `Accept-Language` or the `site-lang` cookie, with a PT/EN switch. `<html lang="pt-BR">` is also sent on English responses, and there is no `Vary: Accept-Language`.                        | `Accept-Language: en-US` and `Cookie: site-lang=en-US` return identical English pages with `<html lang="pt-BR">`. The response's `vary` header lists only the `rsc`/router headers. The header has PT and EN `<button>`s.                                                                                                                                                                                    | medium   | fix here: T008                                                                                                 |
| 4   | robots.txt is missing. It is not a block (Google treats a 4xx as "no restrictions"), but there is no sitemap pointer and no rule for `/jogar` or `/api/`.                                                                          | `curl -sI https://redzoneboss.com/robots.txt` returns 404 `text/html` (the not-found page).                                                                                                                                                                                                                                                                                                                  | medium   | fix here: T004                                                                                                 |
| 5   | sitemap.xml is missing, and it is needed to submit the site to Search Console and Bing.                                                                                                                                            | `/sitemap.xml` and `/sitemap_index.xml` both return 404.                                                                                                                                                                                                                                                                                                                                                     | low      | fix here: T004                                                                                                 |
| 6   | Soft 404: the closed game answers 200 with the not-found page. It carries `noindex`, so it is unlikely to be indexed, but the status is wrong.                                                                                     | `/jogar`, `/jogar/login` and `/jogar/dashboard` return 200 with `x-matched-path: /404`, `content-disposition: inline; filename="404"`, `<meta name="robots" content="noindex">` and the title "404: This page could not be found.". An unknown URL (`/does-not-exist`) correctly returns 404.                                                                                                                | medium   | fix here: T005                                                                                                 |
| 7   | No canonical, so parameter variants are not consolidated.                                                                                                                                                                          | No `<link rel="canonical">` in any variant. `/?utm_source=x` returns 200 with the same page.                                                                                                                                                                                                                                                                                                                 | medium   | fix here: T006                                                                                                 |
| 8   | `SITE_CONFIG.url` defaults to `https://redzonebossgame.com`, a domain that is unregistered, and `metadataBase` comes from `VERCEL_URL`. Live output is correct today only because the environment variable is set.                 | `git show origin/main:packages/website/lib/constants.ts` shows the default. `whois redzonebossgame.com` returns "No match", and `dig` returns no A record. `app/layout.tsx` sets `metadataBase` to `https://${VERCEL_URL}`. Live `og:url` and the JSON-LD `url` read `https://redzoneboss.com`.                                                                                                              | medium   | fix here: T006                                                                                                 |
| 9   | JSON-LD is not in the served HTML: `next/script` injects it after hydration.                                                                                                                                                       | `grep -o '<script[^>]*type="application/ld+json"'` returns 0 tags. The Organization and WebSite objects exist only as escaped strings in the RSC payload (`self.__next_f`).                                                                                                                                                                                                                                  | medium   | fix here: T007                                                                                                 |
| 10  | The WebSite JSON-LD description is in English in every response.                                                                                                                                                                   | The payload of the `pt-BR` response holds `SITE_CONFIG.description['en-US']`.                                                                                                                                                                                                                                                                                                                                | low      | fix here: T007                                                                                                 |
| 11  | The quickstart's JSON-LD check cannot fail: it passes on today's broken page.                                                                                                                                                      | `grep -c 'application/ld+json'` on the live `pt-BR` HTML returns 1, because the string sits inside the RSC payload and no tag exists. The check should match `<script type="application/ld+json"` and parse it. The wording change to `quickstart.md` needs the user's ok.                                                                                                                                   | low      | fix here: T007                                                                                                 |
| 12  | The meta description is the old copy and is too long. It is not the design's lede.                                                                                                                                                 | PT is 195 characters ("Redzone Boss é uma simulação profunda…") and EN is 197. The rough truncation proxy is 120–158 characters.                                                                                                                                                                                                                                                                             | medium   | fix here: T009                                                                                                 |
| 13  | Link previews are in English for any preview bot that sends no Portuguese language header. Such clients get `og:locale` `en_US`, with `pt_BR` as the alternate. Whether the real WhatsApp fetcher sends one is inferred, not seen. | Fetched with the WhatsApp and facebookexternalhit UAs and no `Accept-Language`: English `og:title`/`og:description`, `og:locale="en_US"` and `og:locale:alternate="pt_BR"`.                                                                                                                                                                                                                                  | medium   | fix here: T009                                                                                                 |
| 14  | There is no share image: a link shows no picture, and `summary_large_image` is set without an image.                                                                                                                               | No `og:image` and no `twitter:image` in any variant. `twitter:card=summary_large_image`.                                                                                                                                                                                                                                                                                                                     | medium   | fix here: T012                                                                                                 |
| 15  | The icons are the old helmet and heavy. There is no apple-touch-icon and no manifest, and the game uses `/logo.png`.                                                                                                               | `<link rel="icon" href="/favicon.ico?…" sizes="256x256">` is 91,593 bytes. `/manifest.json` and `/manifest.webmanifest` return 404. `/logo.png` is 148,346 bytes.                                                                                                                                                                                                                                            | low      | fix here: T012; no manifest, as the site is not an installable app                                             |
| 16  | The preview screenshot shows NFL marks (a trademark risk).                                                                                                                                                                         | `/centralPreview.webp` (1440×1180, 56 KB) shows "GREEN BAY PACKERS", "Lambeau Field", "NFC North", the players "S. Vea", "S. Thomas" and "N. Carr", about 32 team abbreviations and the team color squares.                                                                                                                                                                                                  | medium   | fix here: T011                                                                                                 |
| 17  | There is no privacy notice next to a form that collects e-mails. This is LGPD exposure and a trust signal (`page-quality-audit` Step 1).                                                                                           | The page's links are `#top`, `#preview`, `#features`, `#faq`, `#signup`, `mailto:` and Instagram; there is no privacy or terms link. The signup form takes an e-mail. The footer says "Projeto independente" and names no one.                                                                                                                                                                               | medium   | later issue: Privacy notice for the newsletter (LGPD)                                                          |
| 18  | Mobile load is slow in the lab. LCP is the H1, held back by render delay. Inferred cause: the whole page waits on a request-time Suspense boundary, and after T008/T009 it still waits on `connection()` for the game button.      | Lighthouse mobile: Performance 66, FCP 3.5 s, LCP 7.1 s (H1, 83% render delay), TBT 100 ms, CLS 0, 1,095 KiB in total, 394 KiB of unused JS, 52 KiB of legacy JS. First-party JS is 16 chunks, 367 KB compressed. Third parties: GTM/GA (about 479 KB), the PostHog recorder (117 KB) and Ahrefs analytics. Desktop: 99, LCP 0.6 s. No field data.                                                           | medium   | fix here: T018 (added 2026-10-10) for the static shell; lighter third-party tags left for later                |
| 19  | www→apex is a temporary redirect, and `http://www` takes two hops.                                                                                                                                                                 | `https://www.redzoneboss.com/` returns 307 to `https://redzoneboss.com/`. `http://www…` returns 308 to `https://www…`, then 307 to the apex. This is a Vercel Domains setting, not code.                                                                                                                                                                                                                     | low      | later issue: Make the www redirect permanent (308) in Vercel Domains                                           |
| 20  | Every 404, including the closed game after T005, shows Next's default English page, unstyled and with no link home. This conflicts with "Portuguese only" (FR-009).                                                                | The `/does-not-exist` and `/jogar` body reads "404 This page could not be found.", with a white/black default style. The app has no `app/not-found.tsx`.                                                                                                                                                                                                                                                     | low      | fix here: T017 (added 2026-10-10)                                                                              |
| 21  | Once the game opens and the home page links to `/jogar`, `Disallow: /jogar` (contract) keeps Google from ever seeing a `noindex` there. Google can still index the bare URL from links.                                            | `indexing-crawl-health-audit` Step 2: "a noindex on a blocked page is never seen". `contracts/crawl.md` disallows `/jogar`. No `/jogar` URL is linked or indexed today.                                                                                                                                                                                                                                      | low      | later issue: When the game opens, noindex the `/jogar` pages and lift the Disallow                             |
| 22  | The preview screenshot's UI is in English and shows the old helmet logo, on a Portuguese-only site.                                                                                                                                | The image shows "Sign Out", "ADVANCE TO WEEK 4", "AROUND THE LEAGUE" and the helmet at top left. T011 blurs the marks but keeps the English UI.                                                                                                                                                                                                                                                              | low      | later issue: RED-57 clean preview, with the Portuguese game UI and the new logo                                |
| 23  | The Organization JSON-LD has no `logo`. Google recommends it, at 112×112 or larger and crawlable.                                                                                                                                  | Organization has `name`, `url`, `email`, `sameAs` and `contactPoint`. Google's Organization documentation (read 2026-10-10) lists `logo` as recommended.                                                                                                                                                                                                                                                     | low      | fix here: T012 (added 2026-10-10)                                                                              |
| 24  | The keywords meta names the NFL. Google ignores keywords, so it has no value, and it carries the trademark the owner is removing elsewhere.                                                                                        | `<meta name="keywords" content="…,football manager,NFL simulation,football game">` comes from `app/(site)/layout.tsx`.                                                                                                                                                                                                                                                                                       | low      | later issue: Drop the keywords meta                                                                            |
| 25  | The H1 is a slogan without the topic or the brand. The topic terms appear in the title and one H2.                                                                                                                                 | The H1 reads "Chame as jogadas. Comande a franquia.". An H2 reads "Um manager de verdade para o futebol americano". The structure is 1 H1, 6 H2 and 4 H3, with no skipped levels.                                                                                                                                                                                                                            | low      | left: approved RED-54 copy. Revisit only if Search Console shows the page not ranking for its topic queries.   |
| 26  | The title (61 characters) and the planned lede (167 characters) sit slightly above the truncation proxies. The title ends on "Futebol Americano".                                                                                  | PT title: "Redzone Boss - O Simulador de Estratégia do Futebol Americano". Lede per `research.md` R9. The proxies are 50–60 and 120–158 characters.                                                                                                                                                                                                                                                          | low      | left: owner-approved copy, and only the tail would be cut. `ctr-snippet-optimization` needs impressions first. |
| 27  | The brand query collides with "NFL RedZone": searches for the brand show only NFL RedZone and red-zone pages.                                                                                                                      | WebSearch for `"Redzone Boss" futebol americano` returned no result from the site (NFL RedZone on Wikipedia, Lance, and similar). The title, `og:site_name` and the WebSite `name` all carry "Redzone Boss".                                                                                                                                                                                                 | low      | left: the brand is decided. Watch the brand query in Search Console once the site is indexed.                  |
| 28  | The header wordmark link's accessible name does not match its visible text (accessibility, not SEO).                                                                                                                               | Lighthouse `label-content-name-mismatch` on `header a[href="#top"]` (`aria-label="Redzone Boss"`).                                                                                                                                                                                                                                                                                                           | low      | left: outside this SEO issue. Note it for the next site UI change.                                             |

**Checked and fine:**

- **HTTPS and redirects**: HTTPS with HSTS (`max-age=63072000`), and http→https is a 308 in one
  hop. The no-slash form is consistent: `/jogar/` and `/api/` 308 to it. Unknown URLs return 404.
- **Viewport and text**: `width=device-width, initial-scale=1`, and Lighthouse reports legible
  text at 100%.
- **Headings**: one H1, with H2→H3 nesting.
- **The only `<img>`**: it has a Portuguese alt, uses a `next/image` srcset and is lazy-loaded
  below the fold, at 38 KB for the 1200w variant.
- **Content in the HTML**: the FAQ answers are in the served HTML (`<details>`), and all
  navigation uses crawlable `<a href>`.
- **Lighthouse SEO audits**: all pass except `meta-description`. The passing ones include
  is-crawlable, http-status-code, hreflang (none, which is correct for one language), link-text and
  image-alt.
- **Robots signals**: no `X-Robots-Tag`, and the robots meta is `index, follow`.
- **Verification tag**: the Google-Site-Verification UA receives the tag inside `<head>`.
- **Server**: TTFB is 260 ms from the `gru1` edge. Best practices score 100.

## Not applicable yet

| Skill                                       | Why not now                                                                                                                                                                        | When it applies                                                                              |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `page-quality-audit`                        | No templated pages. Step 1 (trust signals) was applied, which gave finding 17.                                                                                                     | First content pages: guides or a devlog.                                                     |
| `duplicate-intent-audit`                    | One URL.                                                                                                                                                                           | Before any batch of similar pages, such as per-team or per-feature pages.                    |
| `internal-linking-audit`                    | Only in-page fragment links.                                                                                                                                                       | Once there are 5 or more real pages.                                                         |
| `content-creation-standards`                | Nothing new is being published.                                                                                                                                                    | The first new page. The privacy notice (17) and the 404 page (20) would be the first.        |
| `content-opportunity-discovery`             | No Search Console queries, and pre-launch the goal is signups.                                                                                                                     | About 3 months after the property has data, or at launch.                                    |
| `ctr-snippet-optimization`                  | No impressions.                                                                                                                                                                    | When pages hold positions 3–15 with enough impressions (its own Step 0 gate).                |
| `traffic-drop-diagnosis`                    | No traffic to drop.                                                                                                                                                                | After launch, when a drop shows up.                                                          |
| `site-migration-safety`                     | Light use only. T008 changes the language of a URL Bing already holds, so after the deploy run its Step 7 checks: a Portuguese title on a no-header fetch, then a recrawl request. | Fully when the game opens under `/jogar`, or when URLs or domains change.                    |
| Structured data beyond Organization/WebSite | Do not add FAQPage: Google stopped showing FAQ rich results on 2026-05-07 (FAQPage documentation, read 2026-10-10).                                                                | Game-level markup (e.g. VideoGame) at launch, after checking Google's current documentation. |

## Monitoring after deploy

From `seo-health-monitoring` (the minimal routine for an early site) and `measurement-discipline`.

1. **Baseline**: this file is the baseline, as of 2026-10-10. Search clicks are about 0, and
   DuckDuckGo/Bing hold the English title. Lighthouse mobile is SEO 91 / Performance 66, and
   desktop is SEO 91 / Performance 99. Record the deploy date of RED-55 next to it.
2. **Connect the engines**:
   - **Search Console**: add a Domain property (DNS verification covers www and http). If a URL
     property already exists, the meta tag already in the page works. Submit
     `https://redzoneboss.com/sitemap.xml`.
   - **Bing Webmaster Tools**: import the property from Search Console and submit the same
     sitemap.
3. **Right after the deploy**:
   - Run URL Inspection on `https://redzoneboss.com/` in both engines. The live test must show
     the Portuguese title, a self canonical, and the two JSON-LD blocks in the HTML. Request
     indexing once; it is quota-limited, so do not repeat it.
   - Run the Rich Results Test (0 errors).
   - Re-scrape the link preview in Facebook's Sharing Debugger, and send a test link in WhatsApp.
4. **At 2, 4 and 8–12 weeks**:
   - Google and Bing/DuckDuckGo show the Portuguese title and snippet.
   - The page indexing report shows 1 indexed URL. `/jogar` appears as "Blocked by robots.txt"
     or "Not found (404)", which is intended.
   - The sitemap is processed without errors.
5. **Weekly, 10 minutes**:
   - Read the Search Console "Data anomalies" page first.
   - Then check clicks against the same weekdays, the indexed count, crawl and 404 errors, the
     sitemap status, and Messages (manual actions, security issues).
   - With fewer than about 100 clicks, use 28-day windows, and never react to impressions or
     position alone.
6. **Change discipline**:
   - Make one change at a time to the home page's title or description.
   - Log each change with its date in the issue's spec folder.
   - Wait 2–4 weeks (rankings) to 4–6 weeks (stable) before judging, and compare with an
     equal prior period.
   - Adding new pages does not count against this limit.
