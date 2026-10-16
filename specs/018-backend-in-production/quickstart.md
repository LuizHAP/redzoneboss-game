# Quickstart: checking RED-18

This issue ships documents and Linear changes, no product code. These checks prove it.

## 1. The three answers are recorded

Read `spec.md` (FR-001 to FR-003) and `research.md` (D1 to D3, D13):

- where the game's server runs in production: inside `packages/website` on the Vercel project of
  redzoneboss.com, never the Express;
- the address: redzoneboss.com/play; pages read in Server Components and change through Server
  Actions, with no public API;
- the deploy order: Supabase applies the migrations on the push to main, then "Publish site"
  publishes after CI and the `Supabase Preview` check are green.

Expected: one answer each, with the reason the in-memory design cannot stay (D1).

## 2. The backlog holds the road to the beta

With the Linear MCP or the Linear app, team RedzoneGame:

- the three new delivery issues exist (research D12), each with its "done when": RED-81 (game
  without in-memory state), RED-82 (routes in the Next app, blocked by RED-81) and RED-83 (invite
  and analytics, blocked by RED-11); RED-11 and RED-32 are blocked by RED-82;
- RED-32's description describes removing the Express after the move, not after a NestJS API;
- RED-7, RED-27, RED-28, RED-29, RED-30 and RED-31 are Canceled, each with a comment pointing to
  `specs/018-backend-in-production`;
- RED-52 and RED-53 are Canceled as covered by deliveries 1 and 2; RED-49 and RED-36 are related to
  delivery 1.

Expected (SC-002, SC-003): five deliveries in order, no open issue planning a NestJS API.

## 3. The targets travel with the deliveries

For each of SC-005 to SC-008, find it in the "done when" of at least one delivery issue.

## 4. No product code changed (SC-004)

```bash
git diff --stat origin/main...HEAD -- packages supabase
```

Expected: no output.
