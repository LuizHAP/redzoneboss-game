# Implementation Plan: Kicks Show Their Highlight on the Field, with the Team's Logo

**Branch**: `lpansarini/red-144-field-goal-convertido-nao-mostra-o` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/144-field-goal-highlight/spec.md`

## Summary

Since RED-111, kicks reach the field with their players drawn, and over players the field draws only the big word, never the kick scene's badge. The fix has two parts:

- The overlay over players also draws the badge, but only for kicks (field goal, punt, kickoff formations). This brings back "FG GOOD · 19 YDS", NO GOOD, BLOCKED, the return yards and TOUCHBACK.
- The badge and the big word's line render their parts with the team's logo (`TeamMark`) in place of the abbreviation. The screen reader's text keeps the abbreviation.

Everything is client code in `packages/website/game`. The server, the shared rules and the big word's rule do not change.

## Technical Context

**Language/Version**: TypeScript 5, React 19

**Primary Dependencies**: Next.js App Router, Tailwind, Vitest + Testing Library

**Storage**: none

**Testing**: `yarn workspace @endzone/website run vitest run <path>` (the game's Vitest project)

**Target Platform**: the live game screen (`/play/game/[gameId]`)

**Project Type**: web (the game under `packages/website/game`)

**Performance Goals**: no extra render work beyond one badge per kick

**Constraints**: components at most 200 lines; types in `types.ts`; no comments that narrate

**Scale/Scope**: about 6 files changed and 1 small component added

## Constitution Check

- **I. Spec-Driven from Linear**: RED-144 → `specs/144-field-goal-highlight`. PASS.
- **II. Tested Rules**: the owner's play is reproduced in a component test that fails today ("Unable to find an element with the text: FG GOOD · 19 YDS"). There is a revert check per part. PASS.
- **III. Code Organization**: the new component sits in its own folder under `highlightReplay/components/`, named for what it does. PASS.
- **IV. Deterministic Simulation**: untouched. PASS.
- **V. Versioned Data**: no data. PASS.
- **VI. Measured Features**: no new choice to count (spec, Measurement). PASS.

## Project Structure

### Documentation (this feature)

```text
specs/144-field-goal-highlight/
├── spec.md
├── plan.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

There is no research.md: the cause and the decisions are in the spec's Findings and Clarifications. There is no data-model.md or contracts/: no entity or interface is added.

### Source Code

```text
packages/website/game/
├── lib/gamePlay/
│   └── badgeParts.ts                              # new: a scene badge as WordPart[]
├── components/liveGameUi/
│   ├── highlightReplay/components/
│   │   ├── teamLine/teamLine.tsx (+ types.ts, teamLine.test.tsx)   # new: WordPart[] with logos
│   │   ├── replayBadge/replayBadge.tsx            # renders parts through TeamLine; width counts the logo
│   │   ├── bigWord/bigWord.tsx                    # line as WordPart[] through TeamLine
│   │   └── replayStage/replayStage.tsx            # passes parts; sr-only text unchanged
│   └── fieldVisualization/
│       ├── components/sketchBigWord/sketchBigWord.tsx   # also draws the badge for kicks
│       └── fieldVisualizationKicks.test.tsx       # the owner's play; badge assertions flipped
```

### Design

**`badgeParts(badge: SceneBadge): WordPart[]`** (`lib/gamePlay/badgeParts.ts`)

It returns the badge as parts:

- `badge.parts` when the badge has them;
- `[{ team: badge.team }, ' ' + badge.label]` when `withAbbreviation` is set and the badge has a team;
- otherwise `[badge.label]`.

`replayStage.tsx` today builds this text inline. It now uses `wordLineText(badgeParts(badge), abbreviationOf)` for the screen reader's text, which stays the same string as today.

**`TeamLine`** (`highlightReplay/components/teamLine/`)

- Props: `{ parts: WordPart[]; teamOf: (side: TeamSide) => TeamInfo | null; logoClassName?: string }`.
- It renders inline: text parts as text, and team parts as `TeamMark size="xs"` when the team has a non-empty `logoUrl`, else the abbreviation as text.
- `TeamMark` draws the dark variant in the dark theme. Its `xs` box carries no abbreviation, so a broken logo would show an empty box. Because of that, `TeamLine` keeps its own `onError` fallback to the abbreviation, through a small `TeamLogo` sub-component inside the folder.
- The logo's height follows the text: `h-[1em] w-[1em]` with `inline-block align-[-0.15em]`.
- `data-testid="team-line-logo"` is set on the image.

**`ReplayBadge`**

- `text: string` becomes `parts: WordPart[]` and `teamOf`. It renders `<TeamLine>`.
- The width estimate for the clamp counts each team part with a logo as 2 characters, and each team part without one as the abbreviation's length.

**`BigWord`**

- `line: string | null` becomes `line: WordPart[] | null` plus `teamOf`. The line renders through `TeamLine`.
- Its existing guard `line !== null && line !== ''` becomes "has parts".

**`SketchBigWord`** (the overlay over players)

- It already builds the scene on its stretched clock. It adds `ReplayBadge` with the scene's badge when:
  - `highlight.sketch?.formation` is `field_goal`, `punt` or `kickoff`;
  - the badge exists;
  - the word is not showing.

  These are the same conditions as `replayStage.tsx`.

- `ReplayBadge` needs `ReplayLayerProps`: `scene`, `time`, `size`, `scale`, `colorOf`, `fieldColorOf`. All of them are available from `replayColorsOf`, `replayScaleOf(size)` and the scene.
- The component keeps its name. Its doc line changes to say that it draws the word and, for kicks, the badge.
- The kick formations are a constant in the component's folder, named `KICK_FORMATIONS`.

**`fieldVisualization.tsx`**: no change. `SketchBigWord` is already mounted for the shown highlight while not resting.

**Screen reader**: `ReplayStage` keeps its `sr-only` status with the abbreviation text. `SketchBigWord`'s status reads the word's text today. When the badge shows instead, it reads the badge's text (`wordLineText`), because today it reads nothing for a non-decisive kick.

## Complexity Tracking

None.
