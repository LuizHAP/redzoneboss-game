# Research: The Site's New Design

All open technical points are settled below. The two copy questions (FAQ answers, features text)
stay with the user, as the spec's Clarifications say; they change text only, not the plan.

## R1. The design source, pinned

- **Decision**: build against `Redzone Boss Site.dc.html` in the Claude Design project
  `945bf76b-ae80-49a4-b4bf-d69c2558c777` ("Endzone Simulator Career Mode"), version
  `1791544772236193`, SHA-256 prefix `8e55f2bc2bd92370` (43,267 characters), read on 2026-10-10.
  The copy is pinned in [contracts/copy.md](contracts/copy.md) and the page anatomy in
  [contracts/page.md](contracts/page.md), so a later edit of the design file does not move the
  target silently. A newer design version is a scope change for the user.
- **How it was read**: in Chrome, signed in to claude.ai, through the page's own
  `OmeletteService/GetFile` (`{projectId, path}`). The file is one component in Claude Design's own
  format (`x-dc`, `sc-if`, `sc-for`, `dc-import`), styled inline (91 styled elements, two small
  `<style>` blocks), with its logic and copy in a script (`const T={pt,en}`).
- **What the file holds**: one page with header, top section (`#top`, with the card `#signup`),
  preview (`#preview`), vision, features (`#features`), FAQ (`#faq`), community and footer. The other
  two files of the project (Career Mode Phase 1, Career HQ) are the game's screens and out of scope.
- **Alternatives considered**: building from screenshots only (loses exact values); the
  DesignSync tool (meant only for the `/design-sync` skill).

## R2. Tokens, type and layout from the design

- **Palette** (fixed, dark only):
  - backgrounds: page `#0f0505`, card and feature tiles `#1a0a0a`, vision band `#140707`, input
    `#120707`, footer `#0a0303`, header `rgba(10,3,3,0.94)`;
  - borders: `#2a1313` (section rules), `#2e1717` (dividers), `#3a1c1c` (card, input),
    `#4a2a2a` (outline buttons);
  - text: `#f3eaea` (base), `#ffffff` (titles), `#d6c6c6` (lede, nav), `#c4b2b2` (body),
    `#a89494` (labels, notes), `#7d6767` (placeholder);
  - accents: red `#dc2626` (hover `#b91c1c`), amber `#fbbf24` (link hover `#fde68a`), error text
    `#f87171`, error border `#ef4444`.
- **Type**: Oswald for the wordmark, nav, eyebrows, headings, numbers and buttons (500, 600, 700);
  Barlow for body text (400, 600), 16 px with line height 1.5. Headings are uppercase.
  - Desktop/narrow: `h1` 84/52 px (line height 0.95), `h2` 52/36 px (line height 1).
  - Eyebrows: 13 px, letter spacing 0.16em, amber, with a 28×2 px rule before the top one.
  - Lede 18 px; card title 28 px; feature numbers 40 px red; feature titles 22 px; FAQ questions
    18 px Barlow 600.
- **Layout**:
  - content width 1200 px with 20 px side padding (FAQ 880 px, community 760 px);
  - sticky header 68 px;
  - top section padding 96/112 px (narrow 56/64 px); other sections 104 px (narrow 64 px);
  - grids that wrap by themselves: top `minmax(min(100%,400px),1fr)` gap 48 px; vision
    `minmax(min(100%,360px),1fr)` gap 40/64 px; features `minmax(min(100%,260px),1fr)` with 1 px
    rules between tiles.
- **Breakpoint**: the design switches at 760 px of its own width (`mobile = w < 760`), measured with
  a ResizeObserver. Below it the header hides the nav links and "Receber novidades", and the
  headings and paddings shrink. The build uses a 760 px viewport media query
  (`min-[760px]:` in Tailwind), which matches it for a full-width page.
- **Backgrounds**: the top section has 120 px vertical stripes at 3.5% white over a red radial glow
  from the bottom; the community section has a red radial glow from the top.
- **Decision**: these values become Tailwind classes on the site's components, with the palette as
  named colors in `tailwind.config.ts` (`site.*`), not the theme tokens (R3).

## R3. Dark only, without touching the game's theme

- **Decision**: the site's components use the fixed `site.*` colors, never the light/dark theme
  tokens, so the site is dark whatever theme is saved. The site's wrapper sets `color-scheme: dark`.
  One scoped rule, `body:has(.site-shell)`, paints the page background, so overscroll never shows a
  light body. The site's theme switcher goes (it is used only by the site's header).
- **Why**: next-themes and its `theme` key stay for the game (RED-46 shares one provider in the root
  layout). Forcing a theme there would rewrite the player's preference; ignoring the tokens on the
  site leaves it alone (FR-012, edge case).
- **Alternatives considered**: `forcedTheme` on the provider (it is in the root layout, shared with
  the game); a second, nested provider (next-themes does not support nesting).

## R4. Language: the browser first, then the visitor's choice

- **Decision**:
  - The language is resolved on the server: a `site-lang` cookie (`pt-BR` or `en-US`, one year,
    `SameSite=Lax`) wins. Without it, `Accept-Language` decides as today: Portuguese when it starts
    with `pt`, English otherwise.
  - The PT/EN switch is a form whose two buttons post to a server action. The action sets the
    cookie, and the route renders again in the new language. It needs no script of its own.
  - The site's wrapper carries `lang`, because the root `<html lang>` belongs to the shared root
    layout.
  - The page's `generateMetadata` gives the title, description and Open Graph locale in that
    language.
- **Why**: the design keeps the language in component state and starts in Portuguese. The spec's
  decision (Q3) keeps today's detection and adds a remembered choice. A cookie read on the server
  has no flash of the wrong language, and every component already takes `lang` as a prop.
- **Alternatives considered**: `localStorage` with a client re-render (flash, and the server text
  would be in the other language); `/en` paths (new routes and redirects, beyond the issue).

## R5. The game button in the new header and top section

- **Decision**:
  - `GameButton` keeps its logic (RED-46's flag and session) and takes a placement for its look.
  - In the header it sits beside "Receber novidades" and, like it, shows only from 760 px.
  - In the top section it replaces "Ver o jogo" at every width: the page renders one or the other,
    from the same flag answer.
  - Both take the outline style of "Ver o jogo" (`#4a2a2a` border); the red fill stays with the
    list's buttons.
  - This is a listed deviation, since the design has no game button.
- **Why**: Q1's answer; the outline keeps the design's hierarchy (one red call to action per area).
- **Alternatives considered**: a red game button (two equal red buttons side by side in the
  header); a separate flag read per placement (two answers could disagree inside one render).

## R6. The signup card

- **Decision**:
  - Keep today's form logic: `react-hook-form` with the zod schema, the bot trap, `postSignup`, the
    rate-limit message and the `newsletter_signup` PostHog event. Restyle it as the design's card.
  - On success, the card shows the design's confirmation and keeps it. Today's message disappeared
    after five seconds; that is a listed change, following the design.
  - Name rules and messages stay as today. The invalid-email message becomes the design's text
    ("Digite um email válido." / "Enter a valid email address.").
  - The email field gets the design's red border while it is invalid.
  - "Receber novidades" and "Entrar na lista" are links to `#signup`. The card focuses the name
    field when the address becomes `#signup` (`hashchange`, or on load).
- **Repeated email**: the API answers `success: true` with "You are already signed up!", and the
  page shows its normal success view. So a visitor never learns whether an address was already
  listed. The spec now says "the same confirmation" instead of a separate notice.
- **Alternatives considered**: showing the API's English message (it reveals which addresses are
  listed and is not translated).

## R7. FAQ as an exclusive accordion

- **Decision**: each item is a native `<details name="site-faq">` with a `<summary>`. The first one
  starts open and the others closed, as in the design (`open: 0`). The `+`/`–` sign and its colour
  follow `[open]`.
- **Why**: keyboard and screen-reader support come for free, it needs no script of its own, and
  the shared `name` keeps one item open at a time. Chrome 120, Safari 17.2 and Firefox
  130 honour `name`; in older browsers several items can be open, which only relaxes the design.
- **Alternatives considered**: a client component with state, as in the design (needs JavaScript
  to read any answer).

## R8. The preview image

- **Decision** (Q6):
  - Use a screenshot of the game's current Central, taken from the local stack with the local
    account: `/jogar/dashboard` at 1440 px wide, clipped to 1440×1180 to match the design's frame.
  - Save it as WebP in `public/centralPreview.webp`.
  - Show it with `next/image` inside the design's frame (border, 8 px radius, shadow,
    1440:1180 ratio), with alternative text in each language and the design's note below.
  - The old `public/game-preview.jpg` goes, since only the old hero used it.
- **Deviation**: the design embeds the live Career HQ mockup ("gameday" state). The build shows
  the real Central as it is today: the old header and logo (RED-43) and the week's real data.
- **Privacy**: the Central shows team data only; the capture is checked for the account's email
  before it is committed.

## R9. Components and files

- **Decision**:
  - `app/(site)/page.tsx` composes one section per component.
  - Each section is a server component that takes `lang` and stays within the 200-line limit.
  - The new pieces are the header, wordmark, language switch, top section, preview, vision,
    features, FAQ, community and footer, with a shared eyebrow-and-heading piece.
  - The signup form and the game button are reused and restyled.
  - `header`, `landingHero`, `logo`, `themeSwitcher` and the form's `signupPitch` go, because
    nothing else uses them.
  - The copy moves into `lib/i18n.ts`, keyed as in [contracts/copy.md](contracts/copy.md).
  - The Suspense skeletons are redrawn dark, so the page never flashes light while the language
    is resolved.
  - The site's fonts (Barlow, Oswald) load in `app/(site)/layout.tsx` with `next/font`, the same
    families and weights as the game's layout, so the browser reuses the files.
- **Alternatives considered**: one large page component (breaks the size limit); keeping
  `header`/`landingHero` and restyling them in place (their names no longer describe the
  sections).

## R10. What stays as it is

- Metadata beyond the language-dependent title and description: keywords, robots, Google
  verification, Twitter card, `metadataBase`.
- `StructuredData`, GA/GTM in production, the PostHog provider and page views.
- The `link_clicked` event, through `WrapperLink`, on the email and Instagram links, as today. The
  links within the page (sections, `#signup`) are plain anchors and need no script.
- **Found at T029**: with `cacheComponents`, the page's language-dependent content streams in
  behind the skeleton, as today's three `Suspense` boundaries did. Without JavaScript the skeleton
  stays; the page cannot drop `Suspense`, since Next refuses uncached data outside it.
- The signup API, its rate limit and the `newsletter_signups` table.
- Nothing under `app/jogar` or `game/` changes. The new styles live in components and in the one
  `body:has(.site-shell)` rule, so they cannot reach `.game-shell`.

## R11. Tests

- **Decision**:
  - The site's Vitest project runs in Node. Client pieces (language switch, signup card, focus on
    `#signup`) use a per-file `// @vitest-environment jsdom` and Testing Library, which the website
    already has.
  - Server sections are called as functions and their output is checked, as `gameButton.test.tsx`
    does today.
  - Each test asserts what the visitor sees (text, links, labels, order) or what the server
    receives (the signup body, the cookie).
  - Each new test is shown to fail with its change reverted.
- **Covered**:
  - language resolution (cookie, header, default) and the action's cookie;
  - section order and anchors, in both languages;
  - the FAQ markup (exclusive name, first open);
  - the signup card's states (valid, invalid email, server error, rate limit, repeated email,
    confirmation kept);
  - the game button in both placements with the flag on and off;
  - the scoped background rule;
  - the copy against `contracts/copy.md`.

## R12. Checking the build against the design

- **References**: the design in Claude Design's present mode in Chrome, at 1440 px and at 400 px
  window width, in both languages (its `lang` tweak), with full-page captures stitched by scrolling.
- **Build**: `playwright-cli` at the same widths, against the site run from this worktree. Either
  the user's `yarn dev`, or `npx next dev -p 3100` in `packages/website`, the site-only check used
  since RED-44.
- **Method**: side-by-side screenshots per section, plus a check of the computed colors, sizes and
  fonts of the key elements against [contracts/page.md](contracts/page.md). Every difference goes
  into the deviation list in `tasks.md` as intentional (with the spec or research line) or as a gap
  to fix.
- **Mid-build checkpoint**: once the header and the top section work, the user gets the build next
  to the design at both widths and the open decisions, before the remaining sections are built.

## R13. Copy waiting for the user

- **Decision**: the FAQ answers and the features text are built as in the design. Before the pull
  request, the user gets the ten lines (five answers in each language) and the four features to
  confirm or rewrite. Their answer is recorded in the spec's Clarifications.
- **Why**: the issue says the design's texts were written by Claude Design and must not be
  published unconfirmed.
