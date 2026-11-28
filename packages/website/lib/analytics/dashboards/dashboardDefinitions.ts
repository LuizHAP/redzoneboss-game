import { ACQUISITION_DASHBOARD } from './acquisitionDashboard';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';
import { RETENTION_DASHBOARD } from './retentionDashboard';
import { RETENTION_FUNNEL_DASHBOARD } from './retentionFunnelDashboard';
import type { DashboardDefinition } from './types';

export const DASHBOARDS: DashboardDefinition[] = [
  ACQUISITION_DASHBOARD,
  ENGAGEMENT_DASHBOARD,
  RETENTION_DASHBOARD,
  RETENTION_FUNNEL_DASHBOARD,
];

/** The start of Redzone's PostHog project token, as the live site's bundle carries it. */
export const POSTHOG_PROJECT_TOKEN_PREFIX = 'phc_2IHH70';

/** On every dashboard and insight the sync manages, beside its own `rz:` key tag. */
export const MANAGED_TAG = 'redzone-managed';
