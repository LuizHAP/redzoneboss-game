import { describe, expect, it } from 'vitest';

import { ACQUISITION_DASHBOARD } from './acquisitionDashboard';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';
import { RETENTION_DASHBOARD } from './retentionDashboard';

describe('the dashboards declared before the retention funnel', () => {
  it.each([ACQUISITION_DASHBOARD, ENGAGEMENT_DASHBOARD, RETENTION_DASHBOARD])(
    'keeps the queries of $key',
    (dashboard) => {
      expect(
        dashboard.charts.map((chart) => ({
          key: chart.key,
          events: chart.events,
          query: chart.query,
        }))
      ).toMatchSnapshot();
    }
  );
});
