---
name: sync-dashboards
description: Bring Redzone's PostHog dashboards in line with the dashboards declared in packages/website/lib/analytics/dashboards. Creates or updates each managed dashboard and insight through the PostHog connector, never duplicating or deleting one. Use when the user types /sync-dashboards, and after merging a change to the event catalog or the dashboards.
user-invocable: true
---

## Why

Every feature ships its events in `packages/website/lib/analytics/eventCatalog.ts` and its charts in
`packages/website/lib/analytics/dashboards/` (constitution principle VI). The repository is the
source of the dashboards; this command copies it to PostHog. Run it after the merge, once the code
that sends the new events is deployed, so a new chart does not sit empty for days.

## Steps

1. **Connector.** Load the PostHog connector's `exec` tool (ToolSearch `posthog`). Run
   `call project-get {}`. Stop unless its `api_token` starts with the `projectTokenPrefix` the plan
   below prints (Redzone's project). If it does not, write nothing: tell the user which project the
   connector sees and to log it in to Redzone's PostHog account with `/mcp`.

2. **The plan.** From the repository root run `yarn analytics:dashboards` and save the output in the
   scratchpad. It lists each dashboard and its insights with `name`, `description`, `tags` and, for an
   insight, the `query`. Each carries the tag `redzone-managed` and its own key tag (`rz:<dashboard>`
   or `rz:<dashboard>.<chart>`); the key tag is how both are found again after a rename.

3. **What PostHog has.** Follow the connector's own instructions (load the skills it names, such as
   `building-a-dashboard`, and read a tool's schema before calling it). Find the dashboards and the
   insights that carry `redzone-managed`, and index them by their `rz:` tag. A deleted dashboard or
   insight does not count.

4. **Dashboards.** For each planned dashboard: create it when no dashboard has its key tag, with its
   name, description and both tags; otherwise update its name or description when they differ.

5. **Insights.** For each planned insight:
   - none with its key tag: create it with the name, description, tags and query, on its dashboard;
   - one with its key tag: update the name, description or query that differ, and add it to its
     dashboard when it is not there (the dashboards list is a full replacement: keep the others).
     Compare queries by content, ignoring keys PostHog fills in by itself.

6. **Left over.** An insight or dashboard with `redzone-managed` whose key tag the plan no longer has
   is listed for the user, never deleted.

7. **Admins out.** The charts filter test accounts. Check the project's `test_account_filters` has a
   person filter on `is_admin` with operator `is_not` and value `true` (the server sets `is_admin`
   on every event it sends). Add it to the existing filters when it is missing.

8. **Report.** Dashboards and insights created, updated and left alone, each with its PostHog link,
   and anything left over from step 6. A second run right after reports no change: when it does not,
   find which comparison keeps differing and fix the comparison, not PostHog.
