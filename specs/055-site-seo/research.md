# Research: The Site, Found by Search Engines

## R1. The SEO skill pack

- **Decision**: copy the 14 folders from `~/Documents/Projetos/synchr/website/.claude/skills` into
  `.claude/skills/` byte for byte, next to the project's own skills (`start-issue`, `speckit-*`).
  No skill name collides.
- **Found**: the pack is not versioned in the synchr repository, each folder holds only `SKILL.md`,
  and the skills mention six skills that exist nowhere on this machine: `change-and-decision-log`,
  `backlink-profile-audit`, `content-freshness-audit`, `legal-regulatory-compliance`,
  `protected-field-audit` and `verify-primary-source`. The orchestrator's own rule is "ask, but
  never block", so the audit runs without them and the report says which steps they would have
  covered.
- **Alternatives considered**: adapting the skills to this project (later choice, per the spec);
  symlinks to the synchr folder (not versioned here, breaks on another machine).

## R2. The audit

- **Decision**: after the copy, run `site-audit-orchestrator` against the live redzoneboss.com,
  starting with `seo-growth-stage-strategy`, then `technical-seo-audit` and
  `indexing-crawl-health-audit`. Without Search Console or Bing access, the report states what was
  observed versus inferred. The report goes to `specs/055-site-seo/audit.md`, and every finding is
  marked fixed here, moved to a named issue, or left with a reason (FR-002).
- **Order**: the audit runs before the fixes so it documents the starting point; the fixes are
  re-checked at the end against the same list.

## R3. Portuguese only

- **Decision**: the site keeps only the Portuguese copy.
  - `getSiteCopy()` takes no language.
  - The `Language` prop leaves the site's components, the game button label, the signup form and
    the validation messages.
  - These leave the site: `siteCopyEnUs.ts`, `components/languageSwitch/`, `lib/setLanguage.ts`,
    `lib/resolveLanguage.ts`, `getSiteLanguage` and `getCachedSiteLanguage`, with their tests.
  - The root `<html lang="pt-BR">` already matches; the `lang` wrapper on `SitePage` goes too.
- **Signup API**: its zod schema used the English messages (`createSignupSchema('en-US')`), and the
  card shows the API's error text. Both now use the Portuguese messages.
- **Cookie**: a browser that still holds `site-lang=en-US` is simply ignored; no code reads it.
- **Why**: the user's decision (spec Clarifications). Keeping the plumbing for one language would be
  dead code.
- **Alternatives considered**: Portuguese by default with the English switch (offered; the user
  chose to remove English).

## R4. Reading the clock after the request (cacheComponents)

- **Decision**: `SiteContent` calls `await connection()` (`next/server`) before
  `readGameButtonState()`.
- **Why**: RED-54 found that `isGameOpen`'s `Date.now()` must run after the request's data, or
  Next dev aborts the render and the 15 s cache keeps "closed". Until now the language read
  (cookies and headers) came first; with the language gone, `connection()` takes its place. The
  RED-54 ordering test changes to assert that the flag is read only after `connection()` resolves.

## R5. Crawling rules and sitemap

- **Decision**: Next metadata routes `app/robots.ts` and `app/sitemap.ts`, both static.
  - Robots: allow `/`, disallow `/jogar` and `/api/`, point to the sitemap. The closed game answers
    404 (R6) and its pages are `noindex` once open.
  - Sitemap: one entry, the home page, with its last modification date.
- **Alternatives considered**: static files in `public/` (no access to `SITE_CONFIG.url`).

## R6. A real 404 for the closed game

- **Decision**: `proxy.ts` rewrites to `/404` with `{ status: 404 }`
  (`NextResponse.rewrite(url, { status: 404 })`). The proxy test asserts the status, not only the
  rewrite header.
- **Why**: today the rewrite answers 200 on Vercel (seen live: `x-matched-path: /404`, HTTP 200),
  a soft 404.
- **Check**: `next start` locally, then the live site after the deploy.

## R7. Canonical address and the metadata base

- **Decision**: the root layout's `metadataBase` becomes `SITE_CONFIG.url`. The home page declares
  `alternates.canonical: '/'`, and `SITE_CONFIG.url` defaults to `https://redzoneboss.com`.
- **Why**: `metadataBase` is built from `VERCEL_URL`, the deployment's own `*.vercel.app` address,
  so any relative URL in the metadata (canonical, share image) would point there. Today nothing
  relative exists, which is why `og:url` still reads redzoneboss.com.

## R8. Structured data in the HTML

- **Decision**: `StructuredData` renders plain `<script type="application/ld+json">` elements from
  the server, with `<` escaped as `<`, instead of `next/script`. The WebSite description
  becomes the Portuguese lede.
- **Why**: `next/script` injects them on the client, so the served HTML has none (0 tags on the
  live page). Next's own guidance for JSON-LD is a plain script tag.

## R9. Title and description

- **Decision**: static Portuguese metadata. The title is today's
  `Redzone Boss - O Simulador de Estratégia do Futebol Americano`. The description is the design's
  lede ("Um simulador de gestão de futebol americano…"), 167 characters. Open Graph has locale
  `pt_BR` and no alternate locale.
- **Where**: `app/(site)/page.tsx` exports `metadata` again, since nothing depends on the request.

## R10. Icon, wordmark and share image

- **Decision**: the user ran `logo-prompt.md` in Claude Design (`Redzone Boss Logo.dc.html`, same
  project, assets read at version `1791711221916992`) and chose the ball chevron icon. Its files
  came from the project's `logo/` folder in one download the user approved.
  - `app/favicon.ico` is replaced, not removed: it now holds the design's 16, 32 and 48 px PNGs,
    each drawn for its size, so the tab keeps the hand-tuned 16 px and `/favicon.ico` still
    answers.
  - `app/icon.png` (512) and `app/apple-icon.png` (180) are Next metadata files; the 512 px icon is
    also the Organization `logo` (`/icon.png`, FR-022).
  - `public/brand/` holds the icon SVG, the wordmark SVGs (dark and light, FR-011) and the
    1200 × 630 share image (`share-pt.png`), which is the home page's `openGraph.images` and
    `twitter.images`.
  - The game's layout drops `/logo.png` as its icon and share image, and inherits the root icons.
- **Left out**: the design's lockups, avatar and X cover carry the Red Zone icon, not the ball;
  they are not used by the site. The SVGs keep Claude Design's C2PA provenance block.
- **The game header's `/logo.png`** stays (RED-43).

## R11. Covering the NFL marks in the preview

- **Decision**: recapture the Central from the user's stack, as in RED-54, changing the page just
  before the screenshot:
  - every element holding a team name, city, abbreviation, stadium, conference or division name,
    or player name gets `filter: blur(6px) grayscale(1)`;
  - the team color squares and badges become grayscale.

  The payroll block stays hidden.

- **Why**: blurring at the DOM level hides exactly the marks and keeps the layout readable. Painting
  rectangles over a finished image would need hand-measured coordinates and looks like a patch.
- **Check**: zoom into the result; no name, abbreviation or team color is readable (SC-007).

## R13. The not-found page

- **Decision**: `app/not-found.tsx` at the root, so it answers unknown addresses and the closed
  game's rewrite to `/404`. It shows the wordmark (a link home), a Portuguese title and text, the
  "voltar ao início" button and the footer, inside the site's frame.
- **The frame**: the site's fonts and background lived in `app/(site)/layout.tsx`, which the root
  not-found page does not pass through. They move to `components/siteShell/`, used by both.
- **Title**: a `<title>` element in the page (React hoists it). Next adds `noindex` to the page
  by itself.

## R14. The home page served ready

- **Decision**: the page renders without waiting for anything. Only the game button's two places
  are `Suspense` boundaries around `GameButtonSlot`, which reads the flag and the session: the
  header's falls back to nothing, the top section's to "Ver o jogo", the same as with the game
  closed.
- **Why**: the whole page sat inside one `Suspense` around `SiteContent`, which awaited the
  flag (a Supabase read) and the session, so the static shell held only the skeleton and the
  text arrived with the dynamic part (mobile LCP 7.1 s in the audit). With `cacheComponents`,
  everything outside the two boundaries is now prerendered at build time.
- **Once per request**: `readGameButtonState` is wrapped in React `cache()` and awaits
  `connection()` itself (R4), so the header and the top section share one answer and the session
  is read once. The test environment runs React's client build, where `cache()` does not
  memoize, so this is checked in the code and the production build, not by a unit test.
- **Header button on narrow screens**: it hid through a wrapper `div`; now the button carries
  `hidden min-[760px]:inline-flex`, like the signup link next to it, so the closed state leaves no
  empty item in the header.

## R12. Tests

- Robots and sitemap: call the route functions and assert the rules and URLs.
- Proxy: assert status 404 while closed.
- Structured data: render the component and parse the two scripts' JSON.
- Page metadata: canonical, Portuguese title and description, `pt_BR`.
- `readGameButtonState`: the flag is read after `connection()`.
- Not-found page: Portuguese title, text and link home, inside the site's frame.
- Home page: its markup holds the content while the flag never answers (fails with the old
  page, which served only the skeleton).
- `SitePage`: no language switch, Portuguese text.
- `gameButtonLabel`: Jogar/Continuar only.
- The E2E entry spec asks for "Jogar" instead of "Play", because the site no longer has English.

Each new or changed test is shown to fail with its change reverted.
