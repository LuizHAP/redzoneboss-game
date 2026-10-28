# Implementation Plan: Roster, Schedule and Standings in the career's design

**Branch**: `lpansarini/red-26-aplicar-o-novo-design-em-roster-schedule-e-standings` | **Date**: 2026-10-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/026-career-screens-redesign/spec.md`

## Summary

Restyle the three career screens to the "Carreira" artboards of the Design canvas: drop their page
headers, build every panel with the Central's `HqBlock`, give all inner tabs one underline-tabs
component, and turn the lists into real tables, keeping each screen's data, controls and actions.
Files the restyle rewrites are split to the style guide's limits on the way.

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next 16

**Primary Dependencies**: Tailwind, Radix (Tabs, Dialog, Select), existing game components

**Storage**: none

**Testing**: Vitest + Testing Library (screens and components); the e2e navigation spec checks the
three page testids

**Target Platform**: the game at `/play` (desktop 1440 px, phone 390 px, light and dark)

**Project Type**: web (packages/website)

**Constraints**: no change of data, actions or URLs; tutorial targets kept; contrast 4.5:1

**Scale/Scope**: about 25 component files across the three screens

## Constitution Check

| Principle                | Check                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Spec holds the issue verbatim and the owner's decisions; every rewritten file serves FR-001–FR-004.                                                       |
| II. Tested rules         | Not a rule change. Existing tests keep passing; those asserting the old header/markup are rewritten to what the user sees; the OVR band chip gets a test. |
| III. Code organization   | Rewritten files end under the limits, in `name/name.tsx` folders, types apart (research D4).                                                              |
| IV. Server-authoritative | No data path changes.                                                                                                                                     |
| V. Isolated environments | No migration.                                                                                                                                             |
| VI. Measured             | No new events; reason in the spec's Measurement.                                                                                                          |

## Project Structure

### Documentation

```text
specs/026-career-screens-redesign/
├── spec.md · plan.md · research.md · quickstart.md · tasks.md
└── checklists/requirements.md
```

No data model or contracts: nothing stored or exposed changes.

### Source Code (packages/website/game)

```text
components/ui/underlineTabs/              # new: career-bar-look tabs on Radix (research D2)
components/hq/teamCalendar/               # switches to underlineTabs
screens/rosterScreen/                     # header gone; split into components/
components/roster/
├── rosterSummary/ · playerTable/ · playerGrid/ · ovrChip/ · rosterFilters/
└── playerDetailsModal/ (split: header, details sections, actions)
screens/scheduleScreen/ · components/schedule/{scheduleView,weekSelector,gameCard,yourGame,seedingCard,playoffBracket}/
screens/standingsScreen/ · components/standings/{divisionStandings,leagueRankings,playerPerformance,gameRecords,teamComparison,teamStatistics}/
```

**Structure Decision**: each restyled component moves into its own folder as it is rewritten; shared
looks come from `HqBlock`, `TeamMark`, `OutcomeChip` and the new `underlineTabs`.

## Complexity Tracking

None.
