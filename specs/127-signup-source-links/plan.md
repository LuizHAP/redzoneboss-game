# Implementation Plan: Sign-up Source Links for Prospects Off X

**Branch**: `127-signup-source-links` (Linear branch `lpansarini/red-127-prospeccao-atribuicao-de-cadastros-por`) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/127-signup-source-links/spec.md`

## Summary

The owner approves an off-X prospect in the weekly queue, presses "Gerar link", and copies a
tracked link to paste in the message he sends by hand. The panel `Cadastros por link` then shows,
for every prospect of any channel, how many people signed up through its link, zero included. A
document tells the Marketing which PostHog event and property carries the source.

Technical approach (details in `research.md`):

- A pure function makes the `ref` from the prospect's handle (`_` to `-`, 40 characters, padded
  with the channel, `-2`, `-3` on a collision) and another builds the link
  (`?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`). Both live in
  `admin/lib/prospects/` and are proved through `readCampaign` and `signupOrigin`, so the link can
  never drift from what the site reads (R1, R2).
- A Server Action `createProspectLink`, behind `adminAction`, stores the `ref` of an approved
  prospect off X with one guarded `update ... where ref is null`, so a double press or two admins
  keep one `ref`. The candidate avoids every stored `ref` and every source the sign-ups already
  carry (R3).
- `listSignupSources` becomes a full join of the counted sources and the prospects with a `ref`,
  so a prospect with no sign-up shows 0 and the row carries the prospect's name and channel (R4).
- One small shared component, `CopyLinkButton`, copies the link in the queue card and in the
  `Prospectos` row and keeps the text visible when the clipboard refuses (R5).
- No migration, no new event, no change to the form, the e-mail list, the campaign capture or the
  policy (R6, R7).

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js App Router (Server Actions, Server
Components), Node 24

**Primary Dependencies**: Drizzle ORM (`sql` for the read, the query builder for the write), Zod,
Vitest, Testing Library, `@testing-library/user-event`. No new dependency.

**Storage**: Supabase Postgres. `partner_prospects.ref` (unique, checked by
`partner_prospects_ref_format`) and `newsletter_signups.source` already exist. **No migration.**
Tests run on PGlite built from `supabase/migrations`.

**Testing**: Vitest projects of `packages/website`: `server` (`admin/server/**`, PGlite) and `game`
(`admin/**` outside `admin/server`, jsdom). Run with
`yarn workspace @endzone/website run test <path>`.

**Target Platform**: the admin area of the site (`/admin/partners/queue`, `/admin/partners`,
`/admin/partners/links`), behind `requireAdmin`. No player sees it.

**Project Type**: web application, one workspace (`@endzone/website`) plus one marketing document.

**Performance Goals**: none. The panel reads at most a few hundred prospects and sources; the link
action runs two small reads and one update.

**Constraints**: `ref` matches `^[a-z0-9-]{2,40}$`; each UTM at most 100 characters
(`readCampaign`); components at most 200 lines, services 150, utilities 100, tests 300
(`queueCard.tsx` is 176 lines and `queueChanges.ts` 149, so both stay as they are and the new code
goes in new files); the link points at `SITE_CONFIG.url`, never at `/play` or `/ranking`.

**Scale/Scope**: one admin, tens of prospects.

### Validation limits (what the action writes)

| Field                   | Limit                          | Where it is enforced                                               |
| ----------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `partner_prospects.ref` | `^[a-z0-9-]{2,40}$`, unique    | `partner_prospects_ref_format`, the unique constraint, `refSchema` |
| Action input `id`       | uuid                           | `z.uuid()` in the action's schema                                  |
| Link's `utm_medium`     | the channel, 1 to 7 characters | `PROSPECT_CHANNELS` (`readCampaign` allows 100)                    |
| Link's `utm_campaign`   | `prospeccao`                   | constant                                                           |
| Link's `utm_source`     | the `ref`, at most 40          | same as `ref`                                                      |

### Contract status

Every contract here is internal and ships with this change: a Server Action, two pure functions
and a database read (`contracts/`). The one external contract is the site's own campaign capture
(`readCampaign`, `signupOrigin`, the waiting-list route), which is read, never changed.

### States of the new UI

| Screen                     | Loading                             | Empty                                          | Error                                          | No permission                          |
| -------------------------- | ----------------------------------- | ---------------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| Queue card link block      | "Gerar link" disabled while it runs | no `ref`: the "Gerar link" button              | the action's message in the card's status line | not an admin: not-found page, as today |
| `Prospectos` row           | none                                | no `ref`: "—" and no button                    | clipboard refused: message, link text visible  | as above                               |
| `Cadastros por link` table | server-rendered                     | "Nenhum cadastro veio por link..." (unchanged) | none                                           | as above                               |

### Copy (Portuguese, admin only; no `en`/`no`)

"Gerar link", "Copiar link", "Link copiado.", "Link gerado.", "Não deu para copiar; selecione o
texto e copie.", "Só um prospecto aprovado, fora do X, recebe link.", "Prospecto não encontrado.",
"Não deu para gerar o link.", and in the table "Prospecto" shows `@handle`, or `<name> · <canal>`,
or "—". The admin area is Portuguese only today, like RED-126.

### Design source

No new artboard (spec, Design source). The block reuses the queue card's `BUTTON` class, the
`code` style of the `Prospectos` link cell and the table's cells. The first look at the build is
the owner's, at the end of User Story 1.

### PostHog property names: what is confirmed

Confirmed in the code of `posthog-js` 1.320.0, the version in `node_modules` and the one the site
initialises (`components/postHogProvider/postHogProvider.tsx`, defaults for campaign params):

| Name                                                           | Kind                                                     | Confirmed by                                                                                                                               |
| -------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `utm_source` (and `_medium`, `_campaign`, `_content`, `_term`) | event property, no `$`                                   | `CAMPAIGN_PARAMS` in `utils/event-utils.js`; `_getCampaignParamsFromUrl` writes each key as it is; `save_campaign_params: true` by default |
| `$session_entry_utm_source` (and `_medium`, `_campaign`)       | event property, the page that opened the PostHog session | `session-props.js` prefixes every set-once property with `$session_entry_`; already used by `retentionFunnelDashboard.ts` (RED-130)        |
| `$initial_utm_source`                                          | person property                                          | `getInitialPersonPropsFromInfo` in `event-utils.js`; already used by `retentionFunnelDashboard.ts`                                         |
| `ref`                                                          | not a campaign param                                     | absent from `CAMPAIGN_PARAMS`, and `custom_campaign_params` is `[]` in the init. Only `$current_url` carries it.                           |

**The spec's first draft wrote `$utm_source`.** The code has no such key; the event property is
`utm_source`. The spec's Measurement is corrected, and RED-130's own research (R2) says the same.

**Cannot be verified locally** (needs Redzone's PostHog project, which a developer machine never
reaches, constitution V):

1. That real events in the project carry `utm_source` and `$session_entry_utm_source` after a
   visit through the new link. `quickstart.md` section 4 lists the check for the owner or the
   Marketing, in PostHog's Activity.
2. Whether the site's cookie banner or consent setup drops them for some visitors.
3. That `$session_entry_utm_source` is filled for sessions that began before RED-130's deploy.
4. That `PostHogPageView` fires on a page whose URL has the parameters (the code sends
   `$current_url` with them, by reading the code only).

The document states each item as "confirmed in code" or "check in PostHog", never as seen.

## Constitution Check

_GATE: passed before Phase 0 and again after Phase 1 design._

| Principle                                   | Result | How                                                                                                                                                                                                                                                                         |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear                  | Pass   | The spec holds the original issue verbatim. Every task maps to an FR. Nothing outside the spec is built; the form, the list and the policy are untouched (FR-011, FR-012). Two owner points stay PENDING, not built.                                                        |
| II. Tested rules (non-negotiable)           | Pass   | Each story's tests come first. A revert check (`quickstart.md` section 2) removes each behaviour and names the test that fails. Tests assert the stored `ref`, the rows the panel reads and the text on screen, not state.                                                  |
| III. Code organization                      | Pass   | camelCase files, no `index`, no barrel, types in `types.ts`, new code in new files so `queueCard.tsx` (176) and `queueChanges.ts` (149) stay under their limits, comments only for a non-obvious why.                                                                       |
| IV. Server-authoritative, deterministic     | N/A    | No simulation. The `ref` is decided on the server, from the handle and the stored data, with no randomness.                                                                                                                                                                 |
| V. Isolated environments and versioned data | Pass   | No schema change, no migration. Manual steps run on the local Supabase only; the PostHog check is the owner's, in the real project.                                                                                                                                         |
| VI. Measured features                       | Pass   | The spec's Measurement says why no event is added (the count lives in the database and the panel reads it, as RED-126 decided) and names the properties the Marketing can already chart. `catalogCoverage.test.ts` still passes. No email or prospect name goes to PostHog. |

## Project Structure

### Documentation (this feature)

```text
specs/127-signup-source-links/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── createProspectLink.md      # the Server Action
│   ├── prospectLink.md            # the ref and the link, two pure functions
│   ├── signupSources.md           # what listSignupSources returns and the table shows
│   └── posthogSource.md           # what each PostHog event carries (feeds SIGNUP_ATTRIBUTION.md)
├── checklists/requirements.md
└── tasks.md
```

### Source code (repository root; `W` is `packages/website`)

```text
W/admin/
├── lib/prospects/
│   ├── prospectRef.ts                     # NEW  prospectRefFromHandle(handle, channel, taken)
│   ├── prospectRef.test.ts                # NEW
│   ├── prospectLink.ts                    # NEW  buildProspectLink(ref, channel, baseUrl?)
│   ├── prospectLink.test.ts               # NEW  round trip through readCampaign and signupOrigin
│   └── types.ts                           # EDIT SignupSourceRow gains name, channel, nullable lastAt
├── server/
│   ├── actions/
│   │   ├── createProspectLink.ts          # NEW  'use server', adminAction
│   │   └── queueActions.test.ts           # EDIT player and visitor change nothing
│   ├── prospects/
│   │   ├── assignProspectRef.ts           # NEW  the guarded update and the retry
│   │   ├── assignProspectRef.test.ts      # NEW
│   │   ├── readTakenRefs.ts               # NEW  stored refs, sign-up sources, reserved sources
│   │   ├── isUniqueViolation.ts           # NEW  Postgres 23505, through Drizzle's wrapper
│   │   └── pipeline.test.ts               # EDIT listSignupSources cases
│   └── data/
│       └── listSignupSources.ts           # EDIT full join of sources and prospects with a ref
├── components/
│   └── copyLinkButton/
│       ├── copyLinkButton.tsx             # NEW  "Copiar link", status, link text on refusal
│       ├── copyLinkButton.test.tsx        # NEW
│       └── types.ts                       # NEW
└── screens/
    ├── queueScreen/components/queueCard/
    │   ├── queueCard.tsx                  # EDIT mounts the link block (stays under 200)
    │   └── components/prospectLinkBlock/
    │       ├── prospectLinkBlock.tsx      # NEW  "Gerar link" or the link and its copy button
    │       └── types.ts                   # NEW
    ├── queueScreen/queueScreen.test.tsx   # EDIT mocks createProspectLink, adds the link cases
    ├── partnersScreen/
    │   ├── components/prospectRow/prospectRow.tsx   # EDIT "Copiar link" in the ref cell
    │   └── partnersScreen.test.tsx        # EDIT
    └── signupSourcesScreen/
        ├── signupSourcesScreen.tsx        # EDIT the prospect cell
        └── signupSourcesScreen.test.tsx   # NEW

docs/marketing/
├── SIGNUP_ATTRIBUTION.md                  # NEW  Portuguese, PostHog events and properties
└── PARTNER_OUTREACH.md                    # EDIT "Do aceite ao link" says the panel makes the link
```

**Not touched** (FR-011, FR-012, SC-003): `W/components/signupForm/`, `W/app/api/signup/`,
`W/components/campaignCapture/`, `W/lib/campaign/*` (read and imported by the tests only),
`W/components/privacyPolicy/`, `W/lib/siteCopy/`, `W/lib/analytics/*`,
`W/components/postHogProvider/`, `supabase/migrations/`, `packages/database/src/schema/`,
`W/admin/lib/prospects/prospectRoundSchema.ts` and `W/admin/server/prospects/queueChanges.ts`.

**Structure Decision**: everything is in the existing admin area of `@endzone/website`, in the
folders where RED-123 to RED-126 put their prospect code: pure rules in `admin/lib/prospects/`,
database changes in `admin/server/prospects/`, Server Actions in `admin/server/actions/`, screens
in `admin/screens/`. `queueChanges.ts` is not extended because it is 149 lines (limit 150).

## Complexity Tracking

No violation to justify. Two choices worth a line, both inside the rules:

| Choice                                                                                         | Why                                                                                                                                            | Simpler alternative rejected because                                                                                  |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `assignProspectRef` takes the reader of taken refs as a default parameter                      | the lost-race retry cannot be proved without a reader that misses a ref once; a parameter is smaller than mocking the module                   | Mocking `readTakenRefs` with `vi.mock` couples the test to the import path and hides the real read in the other tests |
| The candidate also avoids sources the sign-ups already carry (beyond the spec's "stored refs") | a new `ref` equal to `instagram` or to an old campaign would take over that source's sign-ups, and the panel would show them as the prospect's | Checking stored refs only is what the spec's FR-002 first said; the spec is amended to match (FR-002, Edge Cases)     |
