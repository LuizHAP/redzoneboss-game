import type { gamePaths } from '@game/navigation/gamePaths';

import type { FeatureName } from '@/lib/analytics/featureCatalog';

export interface HqLinkProps {
  to: typeof gamePaths.roster | typeof gamePaths.schedule | typeof gamePaths.standings;
  label: string;
  feature: FeatureName;
}
