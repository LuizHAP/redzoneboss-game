# Tasks: Where the Game's Server Runs in Production

**Input**: `specs/018-backend-in-production/` (spec, plan, research D1–D12, data-model,
contracts/functionMap.md, quickstart)

**Tests**: none; this issue changes no product code (FR-009). Its checks are `quickstart.md`.

Run everything from the worktree `.worktrees/red-18`. Linear changes go through the Linear MCP, team
RedzoneGame, project Modo Carreira. Issue text in Linear is pt-BR, like the rest of the backlog.

## Phase 1: Setup

- [x] T001 Record RED-78's PR #39, CI run 38948874180, merge 12f9e854 (19:07 UTC), main's run
      38952532982 and finish in `specs/078-live-broadcast-screen/tasks.md` (T017), as RED-78 did
      for RED-77.

  **Done**: the T017 note in `specs/078-live-broadcast-screen/tasks.md`.

---

## Phase 2: User Story 1 - One recorded answer for where the game's server runs (Priority: P1)

**Goal**: the issue's three questions answered in one place (FR-001–FR-005, FR-008).

**Independent Test**: `quickstart.md` step 1.

- [x] T002 [US1] Check `specs/018-backend-in-production/spec.md` and `research.md` against
      quickstart step 1: one answer per question, the in-memory reason in D1.

  **Done**: FR-001–FR-003 and D1–D3 give one answer each; D1 carries the four in-memory pieces and why a suspended, multi-instance function loses them.

- [x] T003 [US1] In `CLAUDE.md`, where the backend is described (Tech Stack, Monorepo Structure),
      say the Express runs only on the developer's machine and point to
      `specs/018-backend-in-production` for the production target (FR-008).

  **Done**: `CLAUDE.md` Tech Stack and Monorepo Structure say the Express is local only and point to this spec.

**Checkpoint**: the decision reads complete without Linear.

---

## Phase 3: User Story 2 - The road to the closed beta, in Linear (Priority: P1)

**Goal**: one issue per delivery, in order, and the NestJS plan out of the backlog (FR-006, FR-007).

**Independent Test**: `quickstart.md` step 2.

- [x] T004 [US2] Create delivery 1 in Linear, "Jogo sem estado em memória: estado da partida no
      banco a cada snap": research D4–D6, data-model; done when SC-005 holds and the week's 15
      games' time is measured (D6); related to RED-49, RED-36, RED-71.

  **Done**: RED-81, related to RED-18, RED-49, RED-36, RED-71 and RED-52; SC-005 and the week's timing in its "Pronto quando".

- [x] T005 [US2] Create delivery 2 in Linear, "Rotas do jogo no app Next, com o usuário vindo da
      sessão": research D2, D7–D10, `contracts/functionMap.md`, the owner's Vercel variables (D3);
      done when SC-006 and SC-008 hold; blocked by delivery 1.

  **Done**: RED-82, blocked by RED-81, related to RED-18 and RED-53; SC-006 and SC-008 in its "Pronto quando", the owner's Vercel steps in its own section. The end-to-end auth bypass that RED-53 asked to keep was added to its scope.

- [x] T006 [US2] Update RED-11 in Linear: blocked by delivery 2; a comment pointing to this spec and
      to research D11 (what of the other games' plays a career keeps).

  **Done**: RED-11 blocked by RED-82, the stale blocks by RED-7 and RED-27 removed, a comment with D11's storage question.

- [x] T007 [US2] Rewrite RED-32's description in Linear for removing `packages/backend` after the
      move (no NestJS); blocked by delivery 2 (research D12).

  **Done**: RED-32 rewritten, moved from project API NestJS to Modo Carreira, blocked by RED-82 only; its stale blocks by RED-7 and RED-28 to RED-31 removed.

- [x] T008 [US2] Create delivery 5 in Linear, "Acesso por convite ao jogo e PostHog no /play":
      allowlist checked in `proxy.ts`, public sign-up closed, password change, PostHog in the game
      with the player identified, SC-007 measured in production, then the owner turns the `game` flag
      on; blocked by RED-11;
      related to RED-62 (Google, optional for the beta).

  **Done**: RED-83, blocked by RED-11, related to RED-18 and RED-62; SC-007 measured in production in its "Pronto quando".

- [x] T009 [US2] Cancel RED-7, RED-27, RED-28, RED-29, RED-30 and RED-31 in Linear, each with a
      comment that the NestJS plan was replaced on 2026-10-16 by `specs/018-backend-in-production`.

  **Done**: the six are Canceled, each with a comment naming where its work went (RED-81 or RED-82, or RED-32 for routes with no screen).

- [x] T010 [US2] Cancel RED-52 (covered by delivery 1) and RED-53 (covered by delivery 2) in Linear
      with a comment each; relate RED-49 and RED-36 to delivery 1.

  **Done**: RED-52 (related to RED-81) and RED-53 (related to RED-82) Canceled with a comment each; RED-49 and RED-36 are related to RED-81 from its creation.

- [x] T011 [US2] Write the new issues' identifiers into the D12 table of
      `specs/018-backend-in-production/research.md` and into `quickstart.md` step 2.

  **Done**: D12 and quickstart step 2 name RED-81, RED-82 and RED-83.

**Checkpoint**: `quickstart.md` step 2 passes.

---

## Phase 4: User Story 3 - What players must get from the deliveries (Priority: P2)

**Goal**: SC-005 to SC-008 each travel with a delivery.

**Independent Test**: `quickstart.md` step 3.

- [x] T012 [US3] Read the "done when" of deliveries 1, 2 and 5 in Linear and confirm each of
      SC-005–SC-008 is in at least one; fix the issue text where one is missing.

  **Done**: SC-005 in RED-81; SC-006 and SC-008 in RED-82; SC-007 in RED-83.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T013 Run `quickstart.md` steps 1–4 and `yarn prettier --check specs/018-backend-in-production
CLAUDE.md`.

  **Done**: step 1 as T002; step 2 read back from Linear (RED-82 blocked by RED-81, RED-11 and RED-32 by RED-82, RED-83 by RED-11; a search for NestJS finds only Canceled issues, RED-11's comment and RED-32's new text); step 3 as T012; step 4 `git diff --stat origin/main -- packages supabase` prints nothing. Prettier clean.

- [x] T015 The owner's change after the first draft (spec Clarifications): Server Components for
      reads and Server Actions for changes instead of REST route handlers under `/play/api/`, in the
      spec (FR-002, FR-004, edge cases), research (D1, D2, D9, D10, D12, new D13 and D14), plan,
      quickstart, `contracts/functionMap.md` (replacing `routeMap.md`), `CLAUDE.md` and Linear.

  **Done**: RED-82 renamed "Servidor do jogo no Next com Server Components e Server Actions, usuário
  vindo da sessão" and rewritten (data layer, one action per file, `verifyPlayer`, reload on a
  deployment change, cache rules); RED-81, RED-83 and RED-32 patched where they named `/play/api/`;
  the comments on RED-11, RED-7 and RED-30 edited the same way.

- [x] T014 OpenQodex review, then push and PR `RED-18: <title>` only on the owner's ok; CI, main's
      run after the merge, and `/finish-issue RED-18`.

  **Done**: (2026-10-16) The OpenQodex review raised three documentation findings over two rounds (the week's accelerate route said to have no server route, the route count, the advisory lock's reason), all fixed; the third round passed with no findings. With the owner's "sim", pushed (the pre-push suite green: backend 1,648, shared 937, website 1,389) and opened PR #40 "RED-18: Decidir onde o Express roda em produção". The owner merged it as 3ce3ac63 at 20:52 UTC; the PR's run 38964785064 finished green after the merge, and main's run 38965383791 was green with Publish site published. `/finish-issue RED-18` deleted the issue from Linear and removed the worktree and the local branch (its `.openqodex/` kept in the job's tmp). Recorded on RED-81's branch.

---

## Dependencies & Execution Order

- T001 first (it closes RED-78's record on this branch).
- US1 (T002–T003) and US2 (T004–T011) are independent; inside US2, T004 before T005 (blocked-by),
  T005 before T006, T006 before T007, T007 before T008; T009 and T010 any time; T011 last.
- US3 (T012) after T004, T005 and T008.
- T013 after every story; T015 after T013 (the owner's change); T014 last.

### Parallel opportunities

- T002/T003 alongside T009/T010.

## Implementation Strategy

US1 and US2 together are the issue's "done": the decision recorded and the issues to build it. US3
is a read-back that the targets travel with the issues. One PR for the whole issue.
