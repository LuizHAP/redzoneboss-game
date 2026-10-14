# Research: A Game's Date Reads the Same Day in Every Time Zone

Facts are from main at 6470e5f and the local database on 2026-10-14.

## D1. One formatter for a game's date

- **Decision**: reuse `game/lib/career/gameDateLabel.ts`. `gameDateLabel(scheduledDate)` formats the
  date in en-US (weekday, month, day) with `timeZone: 'UTC'` and drops the comma: "Mon Sep 14".
  - The Central already uses it in `weekCardHeaderFor.ts`, `upNext.tsx` and `teamCalendar.tsx`.
  - It stays where it is, with its comment, so the diff is only the three places.
  - It gets its own test, `gameDateLabel.test.ts`: `2026-09-14T00:00:00.000Z` reads "Mon Sep 14"
    with the time zone at `America/Sao_Paulo`, `Asia/Tokyo` and UTC, and a date-only `2026-09-14`
    reads the same.
- **Rationale**: the stored value is a calendar day at midnight UTC (all 256 regular-season games
  hold `T00:00:00.000Z`), so reading it in UTC gives back the stored day in any browser. The Central
  has used this since RED-9, so the whole game ends up on one format.
- **Alternatives considered**:
  - A date library: not needed for one format.
  - Parsing the `YYYY-MM-DD` part by hand: same result, more code.
  - Moving the helper out of `lib/career/`: a rename with no behaviour change, left out.

## D2. The schedule card

- **Decision**: `game/components/schedule/gameCard.tsx:59-69, 86-87` drops `gameDate`,
  `formattedDate` and `formattedTime`. The header renders `gameDateLabel(game.scheduledDate)`, and the
  `@ {formattedTime}` span is removed.
- **Rationale**: FR-003. The time was only the browser's offset from midnight UTC ("9:00 PM" in
  UTC-3). A real kickoff time is RED-42's, with its own field.
- The card's format changes from "Sun, Sep 13" to "Mon Sep 14", without the comma, like the Central
  (FR-002).

## D3. The standings' Games tab

- **Decision**: `game/components/standings/gameRecords.tsx:102-109` loses its local `formatDate`.
  The row (line ~209) renders `gameDateLabel(game.scheduledDate)`.
- **Rationale**: same format and same cause as the schedule card.

## D4. The Compare tab's head-to-head list

- **Decision**: `game/components/standings/teamComparison.tsx:370` changes from
  `new Date(game.scheduledDate).toLocaleDateString()` to `gameDateLabel(game.scheduledDate)`.
- **Rationale**: the owner's answer of 2026-10-14. Today it prints a numeric date in the browser's
  own locale ("9/13/2026" in en-US, "13/09/2026" in pt-BR), the day before west of UTC.

## D5. Testing in another time zone

- **Decision**: the tests set the browser's time zone with `vi.stubEnv('TZ', 'America/Sao_Paulo')`
  and restore it with `vi.unstubAllEnvs()` in `afterEach`.
  - Each component test renders the component with a game stored as `2026-09-14T00:00:00.000Z` and
    checks the visible text "Mon Sep 14". The card test also checks that no time ("AM", "PM", "@")
    shows.
  - On today's code they read "Sun, Sep 13" with "@ 9:00 PM" (the card), "Sun, Sep 13" (the Games
    tab) and "9/13/2026" (the Compare tab).
  - New files: `schedule/gameCard.test.tsx`, `standings/gameRecords.test.tsx` and
    `standings/teamComparison.test.tsx`. The three components are driven by props.
  - Each fix is taken back on its own to show its test failing.
- **Rationale**: nothing sets a time zone for the tests, and CI runs in UTC, where the bug doesn't
  show. Checked on 2026-10-14 (Vitest 3.2.7, Node 22, the game project on jsdom): a stubbed `TZ`
  moves `new Date(...)` to Sao Paulo and to Tokyo, also when the process starts with `TZ=UTC` as on
  CI.
- **Alternatives considered**: a `TZ` for the whole test run (in the config or the scripts) would
  change every other test's dates and hide the zone from the test that needs it.

## D6. Out of scope

- `profileScreen.tsx:602` formats the account's `createdAt`, a real instant, so the browser's zone is
  right there.
- Kickoff times and the real game days (RED-42), and the stored Monday dates.
- How playoff dates are generated (`playoffHelper.ts`), and the backend.
- Refactoring `gameCard.tsx`, `gameRecords.tsx` and `teamComparison.tsx` below 200 lines: they were
  over before this change, which only swaps their date code for the shared label.
