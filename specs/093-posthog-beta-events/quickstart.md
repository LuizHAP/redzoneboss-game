# Quickstart: PostHog Events for the Beta

## After the merge and the deploy (owner)

1. The migration `20261025142524_signup_counted_at.sql` reaches the real project through Supabase's
   GitHub integration on the push to main, before the site's deploy; it marks every existing account
   as counted.
2. In Claude Code, log the PostHog connector in to Redzone's PostHog account: `/mcp` → PostHog →
   log out, log in with the account that owns the project whose key starts with `phc_2IHH70`.
3. Run `/sync-dashboards`. It stops if the connector still sees another project. It creates the
   three dashboards (Redzone · Aquisição, Engajamento, Retenção) and their charts, and adds the
   `is_admin` test account filter. A second run reports no change.
4. Check in PostHog → Activity: play a little on redzoneboss.com (sign in, open a game, change the
   speed, finish or simulate it, advance the week) and see `game_login`, `game_started`,
   `game_finished`, `live_speed_changed`, `week_advanced` arrive with your account id. Your admin
   account is left out of the charts by the test account filter, not out of Activity.

## Adding an event later (any feature)

1. The spec's Measurement section names the event, its properties and its chart.
2. Add the event's properties to `packages/website/lib/analytics/eventProperties.ts` (browser or
   server interface) and its description to `eventCatalog.ts`; a part of the game counted by
   `feature_used` goes in `featureCatalog.ts`.
3. Send it with `trackEvent` (browser) or `captureServerEvent` (Server Action or route), and test it
   (`serverEventsForTest('<event>')` on the server, a mocked `trackEvent` in the browser).
4. Put it on a chart in `packages/website/lib/analytics/dashboards/` (or give the catalog entry an
   `offDashboard` reason): `catalogCoverage.test.ts` fails otherwise.
5. After the merge and the deploy, `/finish-issue` runs `/sync-dashboards`.

## Scenarios (spec)

| Scenario                                   | How                                                                    |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| US1-1 funnel steps tied to the account     | step 4 above, then the Acquisition funnel                              |
| US1-2 blocked browser                      | repeat step 4 with an ad blocker: the server events still arrive       |
| US1-3 admins left out                      | the charts after step 3 do not count the owner's admin account         |
| US2 features used                          | open a Central link or a live game tab, read "Recursos usados"         |
| US3 catalog guards                         | `yarn test` (coverage, raw capture) and `yarn typecheck` (event types) |
| US4 born measured, sync without duplicates | a new spec has Measurement; `/sync-dashboards` twice                   |
