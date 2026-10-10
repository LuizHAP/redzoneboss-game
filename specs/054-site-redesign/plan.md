# Implementation Plan: The Site's New Design

**Branch**: `lpansarini/red-54-novo-design-do-site-redzonebosscom` | **Date**: 2026-10-10 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/054-site-redesign/spec.md`

## Summary

Rebuild the site's home page (`/`, in `packages/website`) to the Claude Design file
`Redzone Boss Site.dc.html`, version `1791544772236193` (R1). The page gets the new wordmark and
becomes dark only, with fixed colors that ignore the shared light/dark theme (R3), set in Oswald
and Barlow. It has eight sections, and its copy is pinned in [contracts/copy.md](contracts/copy.md).

The behavior changes are:

- a PT/EN switch that remembers the visitor's choice in a cookie read on the server (R4);
- RED-46's game button moved into the new header and top section (R5);
- the signup card restyled around today's form logic (R6);
- an FAQ built on native exclusive `<details>` (R7);
- a screenshot of the game's current Central as the preview (R8).

Nothing under `/jogar` changes. The work is checked side by side against the design at 1440 and
400 px in both languages (R12), and the user gets a checkpoint once the header and top section
work.

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.1 (App Router, `cacheComponents`),
Node 24.

**Primary Dependencies**: Tailwind CSS 3.4, `next/font/google` (Oswald, Barlow), `next/image`,
`react-hook-form` and zod 4 (existing form), next-themes (left to the game), PostHog, Supabase
(existing signup API).

**Storage**: `newsletter_signups` (unchanged); a `site-lang` cookie in the visitor's browser.

**Testing**: Vitest projects `site` (Node, with a per-file jsdom pragma for client pieces) and
`game` (unchanged); Testing Library; `playwright-cli` for the comparison with the design.

**Target Platform**: modern browsers, desktop and phone; Vercel (one project for the site and the
game).

**Project Type**: web application, a monorepo package (`@endzone/website`).

**Performance Goals**: main content visible within 2.5 s on a typical mobile connection (SC-006).
Two font families in a few weights, one WebP image, no client JavaScript beyond the switch's form,
the signup card and the focus helper.

**Constraints**: dark only without touching the game's saved theme; no horizontal scroll from 320
to 1440 px; the root layout and `/jogar` untouched apart from what R3 needs; style guide limits (200
lines per component).

**Scale/Scope**: one page, 8 sections, about 12 new or restyled components, about 70 strings in 2
languages.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                  | How this plan complies                                                                                                                                                                         | Result |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear | The spec holds RED-54 verbatim with Linear's branch name. Every planned file maps to an FR (Project Structure). The open copy questions stay with the user (R13); no scope is settled silently | Pass   |
| II. Tested Rules           | No game rule changes. Each behavior gets a test that asserts what the visitor sees or what the server receives, proven to fail with the change reverted (R11)                                  | Pass   |
| III. Code Organization     | camelCase folders and files, one section per component, types in `types.ts`, no barrels, no `index` files outside `app/**`, 200-line limit (R9)                                                | Pass   |
| IV. Server-Authoritative   | Not touched: no game code changes                                                                                                                                                              | Pass   |
| V. Isolated Environments   | Signup and flag checks run against the local Supabase only; no migration                                                                                                                       | Pass   |
| Quality Gates              | Quickstart step 1; UI checked in the running site at `localhost:3100` (or the user's `:3000`), and `/jogar` checked unchanged                                                                  | Pass   |

Re-check after Phase 1: unchanged. The design adds no table, no API and no game change.

## Project Structure

### Documentation (this feature)

```text
specs/054-site-redesign/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── copy.md        # the pinned text, both languages
│   └── page.md        # the page anatomy and its measurements
├── checklists/requirements.md
└── tasks.md           # /speckit-tasks
```

### Source Code (`packages/website`)

```text
app/
├── (site)/
│   ├── layout.tsx                 # + Oswald and Barlow (next/font), .site-shell wrapper with lang   FR-001, FR-011
│   └── page.tsx                   # sections in order, generateMetadata per language                FR-002, FR-011, FR-017
└── globals.css                    # + body:has(.site-shell) background, scroll margin for anchors  FR-012, FR-005
components/
├── siteHeader/                    # wordmark, nav, language switch, CTA, game button (wide)        FR-005, FR-013
├── wordmark/                      # REDZONE + BOSS block, two sizes                                 FR-001
├── languageSwitch/                # PT/EN form posting to setLanguage                               FR-011
├── sectionHeading/                # eyebrow + h2                                                    FR-001
├── topSection/                    # eyebrow, h1, lede, CTAs or game button, signup card             FR-005, FR-006, FR-013
├── signupForm/                    # restyled card; signupPitch removed; signupSuccess restyled      FR-008, FR-009
│   └── components/focusOnSignupHash/  # focuses the name field on #signup                          FR-005
├── previewSection/                # frame + Central screenshot + note                               FR-015
├── visionSection/                                                                                   FR-002
├── featuresSection/               # four numbered tiles                                             FR-002, FR-014
├── faqSection/                    # exclusive <details>, first open                                 FR-007, FR-014
├── communitySection/              # email and Instagram                                             FR-016
├── footer/                        # restyled                                                        FR-002
├── gameButton/                    # + placement prop for the outline look                           FR-013
├── skeletons/                     # dark placeholders in the new shapes                             FR-012
├── header/, landingHero/, logo/, themeSwitcher/     # removed                                       FR-012
lib/
├── i18n.ts                        # the design's copy, both languages                               FR-014
├── i18nContext.tsx                # resolve language: cookie, then Accept-Language                  FR-010, FR-011
├── setLanguage.ts                 # server action: validate and set the site-lang cookie           FR-011
└── validations.ts                 # email message from the design                                   FR-009
public/
├── centralPreview.webp            # new                                                             FR-015
└── game-preview.jpg               # removed                                                         FR-015
tailwind.config.ts                 # + site.* colors                                                 FR-001, FR-012
```

**Structure Decision**: everything lives in the existing website package. The site keeps its
`components/` and `lib/` folders; the game's `game/` and `app/jogar/` are not touched.

## Deliveries

Each delivery leaves `/` working and the gates green.

1. **Foundation**:
   - the `site.*` colors and the fonts;
   - the `.site-shell` wrapper and the body rule;
   - language resolution with the cookie and the switch;
   - the copy in `lib/i18n.ts`;
   - the header and the wordmark.
2. **Top section (MVP)**: eyebrow, title, lede, the CTAs or the game button, and the restyled signup
   card with its confirmation and the `#signup` focus. Then the **mid-build checkpoint**: the user
   sees header and top next to the design at both widths, and the decisions to confirm.
3. **The rest of the page**: preview with the Central screenshot, vision, features, FAQ, community,
   footer, and dark skeletons. The old components and the old image are removed.
4. **Metadata and polish**: title and description per language, anchors clearing the header, focus
   styles, no horizontal scroll.
5. **Validation**:
   - the quickstart;
   - the deviation list;
   - the `/jogar` unchanged check;
   - the user's copy confirmation (R13);
   - the gates, then the pull request.

## Complexity Tracking

No violations.
