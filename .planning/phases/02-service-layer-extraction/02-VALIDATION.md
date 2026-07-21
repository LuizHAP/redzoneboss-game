---
phase: 2
slug: service-layer-extraction
status: complete
nyquist_compliant: true
wave_0_complete: true
created: 2026-07-19
---

# Phase 2 — Validation Strategy (retroactive reconstruction)

> Reconstructed 2026-07-19 by /gsd:validate-phase from PLAN/SUMMARY/VERIFICATION artifacts.
> Phase executed and re-verified 2026-02-05 (VERIFICATION.md: passed, 11/11 must-haves).

---

## Test Infrastructure

| Property               | Value                                                                        |
| ---------------------- | ---------------------------------------------------------------------------- |
| **Framework**          | Vitest (workspace @endzone/backend), in-memory SQLite for repository tests   |
| **Config file**        | `packages/backend/vitest.config.ts`                                          |
| **Quick run command**  | `npm run test --workspace=@endzone/backend -- src/repositories src/services` |
| **Full suite command** | `npm run test --workspace=@endzone/backend`                                  |
| **Estimated runtime**  | ~30s full backend (74 files, 952 tests + 3 skipped as of 2026-07-19)         |

---

## Sampling Rate

- **After every task commit:** Run quick command
- **After every plan wave:** Run full backend suite
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

Phase 2 spans 20 plans; rows are grouped by deliverable area (per-plan detail lives in the
plan/summary files).

| Task ID        | Plan  | Wave | Requirement                                                                                                             | Threat Ref | Secure Behavior | Test Type               | Automated Command                                                                    | File Exists                                                            | Status                |
| -------------- | ----- | ---- | ----------------------------------------------------------------------------------------------------------------------- | ---------- | --------------- | ----------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | --------------------- |
| 02-repos       | 01    | 1    | REQ-010 repository pattern (game/team/season/player/stats)                                                              | —          | N/A             | unit (in-memory SQLite) | `npm run test --workspace=@endzone/backend -- src/repositories`                      | ✅ (6 test files)                                                      | ✅ green (2026-07-19) |
| 02-services    | 02–14 | 1–2  | REQ-003 services extracted (schedule split, gameFinalization, stats, season, playerStatsTracker, depthChart, roster, …) | —          | N/A             | unit                    | `npm run test --workspace=@endzone/backend -- src/services`                          | ✅ (20+ test files)                                                    | ✅ green (2026-07-19) |
| 02-controllers | 06–14 | 2    | REQ-003 controllers delegate to services; API contract unchanged                                                        | —          | N/A             | integration             | `npm run test --workspace=@endzone/backend -- src/controllers`                       | ✅ (13 test files + `controllers/__tests__/api-compatibility.test.ts`) | ✅ green (2026-07-19) |
| 02-bgsim       | 15–19 | 2    | REQ-003 backgroundGameSimulation split into focused services                                                            | —          | N/A             | unit + integration      | `npm run test --workspace=@endzone/backend -- src/services/backgroundGameSimulation` | ✅                                                                     | ✅ green (2026-07-19) |
| 02-schedule    | 20    | 2    | Schedule validity (each team once/week, 8 matchups, home/away balance)                                                  | —          | N/A             | unit                    | `npm run test --workspace=@endzone/backend -- src/services/scheduleGenerator`        | ✅                                                                     | ✅ green (2026-07-19) |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior                                                                                                   | Requirement | Why Manual                                                                                                                                                                                                                                                                                                                                                  | Test Instructions                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Controllers ≤200 lines / services ≤150 lines / no `db.*` in controllers (STYLE_GUIDE.md structural limits) | REQ-003     | Enforcement deliberately deferred (decision 2026-07-19): current code violates the limits (`scheduleController.ts` 1,760 lines, 19 raw db calls; `backgroundGameSimulationFacade.ts` 1,473 lines), so an automated rule would be permanently red until a cleanup phase splits them. See `docs/BACKLOG.md` ("Architectural limits not enforced by tooling"). | After cleanup phase: add depcruise `forbidden` rule controllers→db and re-run `npm run lint:arch`; spot-check `wc -l` on controllers/services |
| Live gameplay unaffected by extraction (game playable end-to-end)                                          | REQ-003     | Full-game UX; covered by UAT during phase (02-…-UAT.md) and by the milestone integration check (curl-verified flows, 2026-07-19)                                                                                                                                                                                                                            | Play one live game; save; verify standings update                                                                                             |

---

## Validation Sign-Off

- [x] All tasks have automated verify or documented manual-only rationale
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none)
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [x] `nyquist_compliant: true` set in frontmatter (behavioral coverage complete; structural enforcement is declared manual-only/backlog, not a missing behavior test)

**Approval:** validated 2026-07-19

## Validation Audit 2026-07-19

| Metric     | Count                                                            |
| ---------- | ---------------------------------------------------------------- |
| Gaps found | 1 (structural enforcement missing)                               |
| Resolved   | 0                                                                |
| Escalated  | 1 (deferred to cleanup phase by user decision → docs/BACKLOG.md) |
