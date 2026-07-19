---
phase: 4
slug: monolithic-context-splitting
status: verified
threats_open: 0
asvs_level: 1
created: 2026-07-19
---

# Phase 4 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary                                     | Description                                                                                                                                                                      | Data Crossing                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| frontend engine -> backend schedule API      | Engine issues `fetch()` calls (pause-background-simulation, save-live-result, simulate, advance-week). Moved verbatim during the split; no new endpoints or payloads introduced. | Game state, scores, team/player stats (non-sensitive, local backend) |
| useAdvanceToNextWeek -> backend schedule API | Post-game flow fetch calls (save-live-result, simulate, advance-week). Moved verbatim; no new endpoints/payloads.                                                                | Game results, week advancement (non-sensitive, local backend)        |

---

## Threat Register

| Threat ID | Category          | Component                                   | Disposition | Mitigation                                                                                                                                                                                                                                              | Status |
| --------- | ----------------- | ------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| T-04-SC   | Tampering         | npm/pip/cargo installs                      | accept      | No package installs in this phase. Verified: `git diff --stat` over the full phase-4 commit range shows zero package.json / lock-file changes.                                                                                                          | closed |
| T-04-01   | Tampering         | engine fetch calls to schedule API (04-04)  | accept      | Behavior-preserving move. Verified: diff of sorted, deduped fetch-call URL sets between pre-phase monolith (`git show dc213b2:packages/frontend/src/lib/gamePlay.tsx`) and post-split engine files is empty — identical endpoint set, no new endpoints. | closed |
| T-04-02   | Tampering         | post-game flow fetch calls (04-06)          | accept      | Behavior-preserving move. Verified: same diff technique against `hooks/useAdvanceToNextWeek/*.ts` is empty; `saveGameResult.ts:33-43` payload matches original inline code byte-for-byte (method/headers unchanged).                                    | closed |
| T-04-03   | Denial of Service | build breakage from partial cutover (04-07) | mitigate    | Atomic single-plan cutover with grep gate. Verified: `packages/frontend/src/lib/gamePlay.tsx` deleted; zero `@/lib/gamePlay` bare imports remain (including relative-path variants); frontend typecheck clean.                                          | closed |

_Status: open · closed_
_Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)_

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale                                                                                                                        | Accepted By             | Date       |
| ------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ---------- |
| R-04-01 | T-04-SC    | No package installs occurred in this phase; supply-chain surface unchanged (verified via git diff).                              | user (secure-phase run) | 2026-07-19 |
| R-04-02 | T-04-01    | Refactor moved engine fetch calls verbatim; endpoint/payload set proven identical to pre-phase monolith — no new attack surface. | user (secure-phase run) | 2026-07-19 |
| R-04-03 | T-04-02    | Post-game flow fetch calls moved verbatim; endpoints and payloads proven identical — no new attack surface.                      | user (secure-phase run) | 2026-07-19 |

_Accepted risks do not resurface in future audit runs._

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By               |
| ---------- | ------------- | ------ | ---- | -------------------- |
| 2026-07-19 | 4             | 4      | 0    | gsd-security-auditor |

**Audit notes (2026-07-19):** No `## Threat Flags` sections in any of the 8 SUMMARYs — no executor-flagged new attack surface. Informational hygiene note (not a threat): stray tracked file `packages/frontend/src/components/live-game-ui/coinTossModal/index.test.tsx.backup` imports from `@/lib/gamePlay/types` (valid path) and is excluded by vite/vitest globs; does not affect T-04-03.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-07-19
