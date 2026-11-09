# Quickstart: validating the league news feed

## 1. The rules (no Docker, no server)

```bash
yarn workspace @endzone/league run test domains/news services/news
```

Each rule has a test with a small hand-built week; a blowout that is also an upset makes one item; a
week with nothing standing out makes none; a repeated week adds nothing.

## 2. A simulated season

A test plays a season on PGlite through `advanceSeasonWeek` and checks: every item's numbers match the
games of its week, no item repeats, items per week stay within 0 to 12, and the season's counts of
blowouts, overtime wins, upsets, performances and records sit in the bands set from the NFL.

## 3. The Central and the page

```bash
yarn test:website news
```

The block shows five items by importance then recency, marks the career's team, links to the page and
says there is no news when there is none; the page filters by type, groups by week, pages with "Show
more", and shows the empty state of a filter.

## 4. Measurement

The three events are sent with their properties; `catalogCoverage.test.ts` passes.

## 5. Browser check (owner)

At `localhost:3000/play`: play a week, open the Central and the news page at 1440 and 400 px and
compare with the artboards; use a filter; follow a Central item.

## 6. Gates

`yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test`, then `yarn ci:local <head>`
after the push.
