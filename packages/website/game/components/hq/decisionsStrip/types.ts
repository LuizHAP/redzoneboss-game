import type { HubSnapshot } from '@endzone/shared/types/hub';

export interface DecisionsStripProps {
  source: Pick<HubSnapshot, 'press' | 'draft' | 'tradeProposals' | 'renewals' | 'job'>;
}
