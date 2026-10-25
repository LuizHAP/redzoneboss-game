# Tasks: The Owner Runs the Partner Pipeline From /admin, Fed by the Grok Bot

Paths are relative to `packages/website/` unless they start with `packages/` or `supabase/`.

- [x] T001 `packages/database/src/schema/partnerProspects.ts` and `partnerProspectStatusChanges.ts`,
      migration `supabase/migrations/20261024203808_partner_prospects.sql`, schema test
- [x] T002 `admin/lib/prospects/` (values, round schema, `reviewProspectRound`, labels, totals,
      filters) with tests
- [x] T003 `admin/server/data/` (`readKnownProspects`, `storeProspects`, `listProspects`,
      `listApplications`, `listSignupSources`, `countPartners`) and
      `admin/server/prospects/addProspectRound.ts`
- [x] T004 Actions `importProspects` and `setProspectStatus`; route `app/api/admin/prospects` via
      `receiveProspectRound`; PGlite tests for paste, route, status and lists
- [x] T005 Screens: `partnersFrame` (header, tabs), `partnersScreen` (totals, toolbar, rows, DM
      copy), `applicationsScreen`, `signupSourcesScreen`, `prospectImportScreen`; sidebar item;
      pages under `app/admin/partners/`; tests
- [x] T006 `.env.example`, `CLAUDE.md`; gates, revert proofs, static renders against the design
