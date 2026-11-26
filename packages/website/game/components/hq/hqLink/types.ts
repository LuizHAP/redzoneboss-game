import type { FeatureName } from '@/lib/analytics/featureCatalog';

export interface HqLinkProps {
  to: string;
  label: string;
  feature: FeatureName;
  className?: string;
}
