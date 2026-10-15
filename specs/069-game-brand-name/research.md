# Research: The Game Shows Its Own Name, Never "Endzone"

Facts are from main at 15a252d and the local database on 2026-10-14. The owner took the proposed
answers on 2026-10-14 ("pode fazer o recomendado").

## D1. The live bar

- **Decision**: `game/components/liveGameUi/broadcastHeader/broadcastHeader.tsx:35` renders
  "REDZONE BOSS LIVE". The docblock's "Sticky ENDZONE LIVE bar" (line 4) follows, since it names the
  bar by its text. The pulsing LIVE badge (lines 39-44) is untouched.
- `broadcastHeader.test.tsx` "renders the broadcast branding" and `liveGameBroadcast.test.tsx`
  "composes the broadcast header" (the bar inside the live page) assert "REDZONE BOSS LIVE".
- **Rationale**: the owner's answer 1, a straight swap. The game calls itself "Redzone Boss" in its
  page title, login, signup, welcome modal and quick start guide; the bar's text is in capitals, so
  the name is too, like the site's wordmark.
- **Alternative considered**: "REDZONE BOSS" alone, since the badge already says live. Not chosen.

## D2. The football term on the live field

- **Decision**: `game/components/liveGameUi/fieldVisualization.tsx:242` renders "(N yards to end
  zone)". `fieldVisualization.test.tsx` asserts "(75 yards to end zone)".
- **Rationale**: the owner's answer 2. "end zone" is the NFL's spelling and the play-by-play's: 59
  stored plays say "end zone" (e.g. `matchEngine.ts:85`, "punts … into the end zone. Touchback."),
  none say "endzone".
- **Alternative considered**: leaving the term, since it isn't the old name. Not chosen: the issue's
  done-when counts every visible "endzone".

## D3. The tutorial's first step

- **Decision**: `game/lib/tutorial/tutorialContent.ts:56` reads "Welcome to Redzone Boss!", the welcome
  modal's title (`welcomeModal.tsx:89`).
- **Rationale**: the owner's answer 3. No screen renders `TutorialOverlay` or `TutorialTooltip` today,
  so the text never shows; it would show as soon as the tutorial is wired.
- No test of its own: asserting a constant equals a string proves nothing the guard (D4) doesn't
  already prove; the guard fails on the old title.

## D4. The guard

- **Decision**: `game/noOldGameName.test.ts` reads every non-test `.ts`/`.tsx` file under `game/` and
  `app/play/`, drops comments (lines starting with `*`, `/*` or `//`, inline `/* … */` and
  `{/* … */}`, and a trailing ` // …`), and fails on "endzone" in any case as a word of its own:
  `/(?<![\w@-])endzone(?![\w-])/i`. It lists each offender as `file:line`.
  - The boundaries leave out identifiers (`yardsToEndzone`, `leftEndzoneColor`), imports
    (`@endzone/shared`) and the class name `ring-endzone-primary`.
  - It sits at the root of `game/` because it covers the whole game, like RED-67's guard covers
    every team color.
- **Rationale**: FR-004. Line-based reading, like `noRawTeamTextColor.test.ts`, is enough here and
  needs no parser.
- On today's code it lists exactly the three texts: `broadcastHeader.tsx:35`,
  `fieldVisualization.tsx:242`, `tutorialContent.ts:56`. It flags no comment, identifier, import or
  class name.
- **Alternatives considered**:
  - A TypeScript AST walk over string literals and JSX text: more precise about comments, but the
    class-name token would still need the same boundary rule. More code for the same result.
  - Only the two component tests: they pin two texts and would miss a new "Endzone" anywhere else.

## D5. Tests that fail without the change

- The guard: 3 offenders on today's code (D4).
- `broadcastHeader.test.tsx` and `liveGameBroadcast.test.tsx`: "Unable to find an element with the
  text: REDZONE BOSS LIVE" on today's code.
- `fieldVisualization.test.tsx`: "Unable to find an element with the text: (75 yards to end zone)" on
  today's code.
- Each text is taken back on its own after the fix: its test (and the guard) fails, then passes once
  restored.

## D6. Out of scope

- Internal names: the `@endzone/*` packages, the repository, `.endzone-port`, the `endzone-primary`
  color token, identifiers and comments.
- `packages/backend/src/services/backgroundGameSimulation/playExecution/nflPassLogic.ts:119,144,169`
  ("finds receiver in the endzone"): no stored play has it (0 of 9,012), so it doesn't reach the
  screen.
- The site, the live page's layout and whether the field starts shown (RED-70), and any logo or
  wordmark design.
