# Quickstart: Offseason draft

Run against the local Supabase only. Prerequisites: `yarn db:start`, `yarn db:reset`, the game flag on
(see CLAUDE.md), the site already running at `localhost:3000/play`.

## Automated

```bash
yarn workspace @endzone/league run test src/domains/draft src/services/draft src/services/offseason
yarn test:website
yarn test          # the full suite of every touched workspace
yarn typecheck && yarn lint && yarn prettier --check .
```

Expected: green. The draft tests cover SC-001 to SC-006 (224 slots, no double pick, cap, same seed
same draft, week 1 gate, no real rating in the page data).

## By hand

1. Play a career to the end of a season (the admin fast forward at `/admin` gets there quickly), then
   press "Start the next season". Expected: no rookies are created, the Central shows the draft
   block "Up next" or "On the clock", the career bar shows `Draft`.
2. Try "Play week 1". Expected: refused with a link to the draft.
3. Open `/play/draft`. Expected: board of about 260 prospects with a range and a potential grade,
   best first; the position filter narrows it; no real rating anywhere (check the page's network
   response too).
4. With another team on the clock press "Next pick": exactly one pick appears in the feed. Press "Sim
   to my pick": the draft stops with the coach on the clock. Reload: same pick, same feed.
5. Draft a prospect: he leaves the board and shows in the Roster with the slot salary, four years and
   his real rating. Pick one the cap cannot pay: refused with the space needed; pass the pick.
6. Use auto-pick on the next coach pick, then "Sim to the end". Expected: the draft completes, the
   page shows the coach's class and its payroll, the Central block shows rookies signed and the
   rookie payroll, the undrafted appear in the free agent tab.
7. Play week 1. Expected: it opens; the other teams are within 53 active and 16 practice squad; a
   coach above the limits is warned before and trimmed at week 1 only if he did not trim.
8. Open a career whose year was opened before this feature (a database copy from `main`): no draft,
   week 1 plays as today.
9. Phone width (390px) on the Draft page and the Central block, against the phone artboards.
10. PostHog: with `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; the tests read the five events with
    `serverEventsForTest`.
