import type { PressView } from '@endzone/shared/types/press';

import type { FeatureName } from '@/lib/analytics/featureCatalog';

export type DecisionTone = 'bad' | 'mid';

interface DecisionRowBase {
  id: 'press' | 'draft' | 'rosterCut' | 'trades' | 'renewals' | 'job';
  title: string;
  detail: string;
  tone: DecisionTone;
}

export interface PressDecisionRow extends DecisionRowBase {
  id: 'press';
  press: PressView;
}

export interface LinkDecisionRow extends DecisionRowBase {
  id: 'draft' | 'rosterCut' | 'trades' | 'renewals' | 'job';
  cta: string;
  to: string;
  feature: FeatureName;
}

export type DecisionRow = PressDecisionRow | LinkDecisionRow;
