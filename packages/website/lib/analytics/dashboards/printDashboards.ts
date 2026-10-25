import { DASHBOARDS, MANAGED_TAG, POSTHOG_PROJECT_TOKEN_PREFIX } from './dashboardDefinitions';

// What /sync-dashboards writes to PostHog: each dashboard and insight with the tags it is found by.
const plan = {
  projectTokenPrefix: POSTHOG_PROJECT_TOKEN_PREFIX,
  dashboards: DASHBOARDS.map((dashboard) => ({
    name: dashboard.name,
    description: dashboard.description,
    tags: [MANAGED_TAG, `rz:${dashboard.key}`],
    insights: dashboard.charts.map((chart) => ({
      name: chart.name,
      description: chart.description,
      tags: [MANAGED_TAG, `rz:${dashboard.key}.${chart.key}`],
      query: chart.query,
    })),
  })),
};

process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
