# Specification Quality Checklist: Playable Demo Match With No Sign-up (1 Quarter Against the AI)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-04
**Feature**: [spec.md](../spec.md)

## Content Quality

- [ ] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [ ] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [ ] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [ ] No implementation details leak into specification

## Notes

- No [NEEDS CLARIFICATION] marker is left. The owner asked for the recommended option at every
  decision, so nine gaps were decided unattended and recorded under Clarifications, Session
  2026-12-04, each with the alternative not taken. The owner confirms them before
  `/speckit-plan`.
- The implementation boxes are unchecked on purpose. The spec names the four client files that
  reach the server, the facade methods, the flag table, the event catalog and the dashboard file,
  because the issue itself asks for "um adaptador" over the live screen and a named measurement.
  For the same reason it reads for the owner, not for a non-technical reader. SC-002 and SC-003
  name test databases and counts for the same reason.
- Blocked on design: the four artboards under Design source are not drawn, and the canvas could
  not be reached from the session that wrote this spec. The plan waits for them. The Portuguese
  copy in FR-014 and FR-016 is a draft until they are.
- Not grounded in the code yet:
  - That one snap can run with no database handle. `playLivePlay` throws "Database not
    available" and `executeExtraPoint` returns early with no handle, so the plan has to separate
    the snap from its writes (FR-010).
  - That a quarter ends cleanly on the clock. Quarter count is fixed at four in the facade; the
    rule that completes the game at the end of quarter 1 does not exist and needs a league test
    (FR-006).
  - The size of the frozen teams file and the exact number of snaps in a demo quarter. The
    issue's "about 5 minutes" and this spec's cap of 120 snaps and budget per address are
    estimates until measured (FR-018, FR-019, SC-005).
  - How the demo keeps the live screen's own events quiet (FR-023). Six call sites send them
    straight through `trackEvent`; the plan picks the switch.
- Grounded in code: the demo-relevant live page, `LiveGameScreen`, `LiveGameBroadcast`
  (`spectator`), `useLiveGameBroadcast`, `useGuidedFirstGame`, `usePostGameAdvance`,
  `useGameEngine`, `executePlayAsync`, `openingKickoff`, `requestSnap`, `finishLiveGame`,
  `readLiveGame`, `catchUpLiveGame`, `watchedGames`, `playSnap`, `kickoff`, `playerAction`,
  `liveChange`, `BackgroundGameSimulationFacade` (`runLiveChange`, `finishInOneChange`,
  `playLivePlay`, `executeExtraPoint`, `handleEndOfQuarter`), `toSituation`, `applySituation`,
  `rostersOf`, `applyRosters`, `createWorker`, `proxy.ts`, `app/ranking/layout.tsx`,
  `gameShell.tsx`, `usePlaySessionTracker`, `rateLimit.ts`, `gameAvailability.ts`,
  `setFeatureFlag.ts`, `flagLabels.ts`, the two feature-flag migrations, `trackEvent.ts`,
  `eventProperties.ts`, `retentionFunnelDashboard.ts`, `cityOnlyTeams.ts`, `readCampaign.ts`,
  `accountOriginSwitch.ts`, `users.ts` (`GUIDED_GAME_STATES`), `deployWebsite.sh` (Vercel) and
  the Linear issue.
- Not verified, as in the issue: the anonymous Supabase login and the real cost per career, since
  option A is out of scope.
