# Implementation Plan: The Site, Found by Search Engines

**Branch**: `lpansarini/red-55-seo-do-site-redzonebosscom-skills-de-seo-no-projeto-e` |
**Date**: 2026-10-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/055-site-seo/spec.md`

## Summary

Bring the synchr SEO skill pack into the repository, audit the live site with it, and fix the
technical basics:

- crawling rules and a sitemap;
- a real 404 for the closed game;
- a canonical address, with the metadata base on the production domain;
- JSON-LD in the served HTML;
- a Portuguese-only site, removing the English copy and the RED-54 language switch;
- the design's lede as the description.

The new brand's icon and share image come from the user's Claude Design export
([logo-prompt.md](logo-prompt.md)), with an interim icon if it is late. The NFL marks in the
preview screenshot are blurred until RED-57.

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.1 (App Router, `cacheComponents`),
Node 24.

**Primary Dependencies**: Next metadata routes (`robots.ts`, `sitemap.ts`, `icon`), `next/og` (only
for the interim icon), `next/server` `connection()`, sharp (image checks), `playwright-cli`
(recapture).

**Storage**: none new; the `site-lang` cookie stops being used.

**Testing**: Vitest `site` project (Node, jsdom per file where needed); `curl` against
`next start`; the live site after the deploy.

**Target Platform**: Vercel, redzoneboss.com.

**Project Type**: web application (`@endzone/website`) plus `.claude/skills/` content.

**Performance Goals**: no regression. The home page loses the cookie and header reads but keeps the
dynamic game-button read.

**Constraints**: `/jogar` unchanged except the 404 status and its icon; no image or text with NFL
marks; the user deploys (the Vercel CLI refuses an agent's production deploy).

**Scale/Scope**: 14 skill folders; about 20 website files touched, 6 removed; one recaptured image;
brand assets from the export.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                  | How this plan complies                                                                                                                         | Result |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear | RED-55 verbatim with both scope comments; every planned file maps to an FR (Project Structure); the decisions are in the spec's Clarifications | Pass   |
| II. Tested Rules           | No game rule changes; each changed behavior gets a test proven to fail with its change reverted (research R12)                                 | Pass   |
| III. Code Organization     | camelCase files, metadata route names under `app/` (style guide exception), no barrels, types in their own files                               | Pass   |
| IV. Server-Authoritative   | Not touched                                                                                                                                    | Pass   |
| V. Isolated Environments   | Local Supabase only; no migration                                                                                                              | Pass   |
| Quality Gates              | Quickstart steps 1 and 3; the live check after the user's deploy                                                                               | Pass   |

Re-check after Phase 1: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/055-site-seo/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/crawl.md     # robots, sitemap, status codes, head tags
├── logo-prompt.md         # the Claude Design prompt (FR-014)
├── audit.md               # the audit report (FR-002), written during implementation
└── checklists/requirements.md
```

### Source Code

```text
.claude/skills/<14 SEO skills>/SKILL.md                      # copied unchanged                  FR-001
packages/website/
├── app/
│   ├── layout.tsx                    # metadataBase from SITE_CONFIG.url                       FR-006, FR-008
│   ├── robots.ts, sitemap.ts         # new metadata routes                                     FR-003, FR-004
│   ├── icon.png, apple-icon.png      # from the Claude Design export (or icon.tsx interim)    FR-012
│   ├── favicon.ico                   # removed (old helmet)                                    FR-012
│   ├── (site)/page.tsx               # static Portuguese metadata, canonical, share image      FR-006, FR-010, FR-013
│   ├── (site)/layout.tsx             # the site's fonts and frame move to SiteShell            FR-020
│   ├── not-found.tsx                 # Portuguese not-found page in the site's look            FR-020
│   └── jogar/layout.tsx              # drops /logo.png as icon and share image                 FR-012
├── proxy.ts                          # rewrite with status 404                                  FR-005
├── components/
│   ├── structuredData/               # plain JSON-LD scripts, Portuguese description           FR-007
│   ├── sitePage/                     # static page; siteContent.tsx and the skeleton removed   FR-021
│   ├── gameButtonSlot/               # the game button's two places, streamed                  FR-021
│   ├── gameButton/readGameButtonState.ts  # connection(), once per request (cache)            FR-009, FR-021
│   ├── siteShell/                    # the site's fonts and frame, shared with the 404         FR-020
│   ├── siteHeader, topSection, previewSection, visionSection, featuresSection, faqSection,
│   │   communitySection, footer, sitePage, gameButton, signupForm   # no Language prop        FR-009
│   └── languageSwitch/               # removed                                                  FR-009
├── lib/
│   ├── constants.ts                  # url default, Portuguese description only               FR-008, FR-010
│   ├── siteCopy/                     # Portuguese only; siteCopyEnUs removed                   FR-009
│   ├── validations.ts                # Portuguese messages only                                 FR-009
│   ├── i18n.ts, i18nContext.tsx, resolveLanguage.ts, setLanguage.ts,
│   │   getCachedSiteLanguage.ts      # removed                                                  FR-009
├── public/
│   ├── centralPreview.webp           # recaptured with the marks blurred                       FR-019
│   └── brand/                        # icon, lockups (wordmark SVG), share image from export   FR-011, FR-013
tests/entry.spec.ts                   # "Jogar" instead of "Play"                                FR-009
```

**Structure Decision**: everything stays in the website package, plus the skills folder. `game/`
is not touched.

## Deliveries

1. **Skills and audit**: copy the pack; run the audit; write `audit.md`.
2. **Crawl basics**: robots, sitemap, the 404 status, the metadata base and canonical, JSON-LD in
   the HTML, description, `SITE_CONFIG.url`.
3. **Portuguese only**: remove English and the language plumbing; `connection()` before the flag;
   the E2E label.
4. **Preview**: recapture with the marks blurred (needs the user's stack and the local flag on).
5. **Brand**: the Claude Design export into `public/brand/` and the icons; interim icon if late. The
   Organization data gains the logo.
6. **Audit additions** (2026-10-10): the Portuguese not-found page; the home page served ready
   with only the game button streamed.
7. **Validation**: quickstart steps 1 to 4, self-review, push and PR after the user's ok. The
   user deploys; then the live check (step 5).

## Complexity Tracking

No violations.
