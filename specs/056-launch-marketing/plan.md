# Implementation Plan: Launch Marketing, Partner Program and Privacy Policy

**Branch**: `lpansarini/red-56-divulgacao-posts-no-x-parcerias-com-paginas-de-nfl-e-canal` |
**Date**: 2026-10-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/056-launch-marketing/spec.md`

## Summary

The site learns where each sign-up came from and gets the pages a launch needs:

- **Origin of a sign-up**: a `ref` or UTM link is read on any site page, kept for the visit, and
  recorded with the sign-up (`source` holds the partner or the UTM source, and three new columns
  hold medium, campaign and content).
- **`/partners`**: the partner proposal, the media kit and an application form stored in a new
  `partner_applications` table.
- **`/supporters`**: supporters listed from repository data, with an empty state at launch.
- **`/privacy`**: the LGPD policy, linked from both forms and every footer.
- **Community links**: a WhatsApp Channel and a Discord link show only when their addresses are
  configured.

The launch material itself is documentation in `docs/marketing/`: the plan with its funnel and
calendar, the X posts revised to the current facts, the partner outreach and proposal, the owner's
checklist, and the price and channel decisions. Research: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 on Node 24.

**Primary Dependencies**: Next.js 16 (App Router, `cacheComponents`) and React 19 for the site;
react-hook-form and zod for the forms (already used by the sign-up); supabase-js for the inserts;
Drizzle for the new table's schema and migration. No new package.

**Storage**: Supabase Postgres.

- `newsletter_signups` (a table taken over from the real project) gains `utm_medium`,
  `utm_campaign` and `utm_content` through a custom migration.
- `partner_applications` is new, defined in the backend's Drizzle schema, with RLS and insert
  policies for `anon` and `service_role`, as `newsletter_signups` has.
- Supporters are a typed list in the site's code, not a table.

**Testing**: Vitest. The site project for the pages, forms, routes and campaign capture (jsdom where
the browser is needed); the backend project on PGlite for the migrations.

**Target Platform**: redzoneboss.com on Vercel (published by RED-58 after a green `main`).

**Project Type**: monorepo web application; this change lives in `packages/website`, plus the
schema and migrations under `packages/backend` and `supabase/migrations`, and `docs/marketing/`.

**Performance Goals**: the three pages are static (prerendered); the forms add one request each.

**Constraints**:

- no mark of the real league on any new page or document (spec FR-014);
- no price on the site (FR-015);
- the agent never posts, creates accounts, sends messages or touches payment providers;
- Portuguese only on the site (RED-55).

**Scale/Scope**: three pages, two routes (one changed, one new), one client component that reads the
campaign, two migrations, about ten components, three marketing documents.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                           | How this plan complies                                                                                                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-Driven from Linear          | Started with `/start-issue RED-56`; the spec holds the issue and both scope comments verbatim, and the research is kept beside it. Every file maps to an FR (Project Structure).                              |
| II. Tested Rules                    | Tests cover the campaign rules (valid and invalid `ref`, precedence, the visit), both routes (origin recorded, honeypot, duplicates, validation), the pages' required content, and both migrations on PGlite. |
| III. Code Organization              | camelCase folders and files, types in `types.ts`, components under 200 lines, routes small with logic in `lib/`.                                                                                              |
| IV. Server-Authoritative Simulation | The game and its engine are untouched.                                                                                                                                                                        |
| V. Isolated Environments and Data   | Both schema changes are new migrations; no applied migration is edited. Local tests use PGlite. Nothing reaches the real project except through the merge.                                                    |
| Quality Gates                       | Full suites, typecheck, lint, `lint:arch`, Prettier and build; the pages checked on the user's stack.                                                                                                         |

Result: PASS. Post-design re-check: PASS (one new table and three nullable columns; no new package).

## Project Structure

### Documentation (this feature)

```text
specs/056-launch-marketing/
├── spec.md
├── research-2026-10-10.md   # the issue's research, kept as the record
├── plan.md                  # this file
├── research.md              # Phase 0: technical decisions (D1–D10)
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── campaignCapture.md   # ref/UTM rules and how a sign-up records them
│   ├── partnersApi.md       # POST /api/partners
│   └── sitePages.md         # /partners, /supporters, /privacy, footer, sitemap
├── checklists/requirements.md
└── tasks.md                 # Phase 2
```

### Source Code (repository root)

```text
supabase/migrations/<ts>_signup_campaign.sql                      FR-004 (custom: three columns)
supabase/migrations/<ts>_partner_applications.sql (+ meta/)       FR-009, FR-010
packages/backend/src/db/schema/partnerApplications.ts (+ schema.ts line)   FR-009
packages/backend/src/db/signupCampaignMigration.test.ts           FR-004, FR-009, FR-010
packages/website/lib/campaign/{readCampaign,campaignStore,signupOrigin,types}.ts (+ tests)   FR-001–FR-004
packages/website/components/campaignCapture/campaignCapture.tsx (+ test)   FR-003
packages/website/app/(site)/layout.tsx                            FR-003 (mounts the capture)
packages/website/components/signupForm/{signupForm,postSignup}.tsx (+ tests)   FR-004, FR-006
packages/website/app/api/signup/route.ts (+ route.test.ts)        FR-004
packages/website/lib/validations.ts                               FR-004, FR-009
packages/website/app/api/partners/route.ts (+ test), lib/partners/savePartnerApplication.ts   FR-009, FR-010
packages/website/app/(site)/partners/page.tsx, components/partnerProgram/, components/mediaKit/, components/partnerForm/   FR-007–FR-010
packages/website/app/(site)/supporters/page.tsx, components/supporterList/, lib/supporters/supporters.ts   FR-011
packages/website/app/(site)/privacy/page.tsx, components/privacyPolicy/   FR-005
packages/website/components/footer/footer.tsx, components/siteHeader/siteHeader.tsx, app/sitemap.ts   FR-006, FR-012
packages/website/components/communityLinks/, lib/constants.ts     FR-013
packages/website/lib/siteCopy/*                                   FR-006 (the legal line)
docs/marketing/{LAUNCH_PLAN,X_POSTS,PARTNER_OUTREACH}.md, docs/README.md   FR-016
```

**Structure Decision**: site work stays in `packages/website`, following the sign-up's patterns
(`app/api/signup`, `components/signupForm`, `lib/validations`). The new table joins the backend's
Drizzle schema because every migration is generated from it.

## Complexity Tracking

No constitution violations to justify.
