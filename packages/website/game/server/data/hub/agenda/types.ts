import type { HubSnapshot } from '@endzone/shared/types/hub';
import type { EmployedOfferView } from '@endzone/shared/types/job';
import type { PressView } from '@endzone/shared/types/press';

import type { AgendaItemType } from '@/lib/analytics/eventProperties';
import type { FeatureName } from '@/lib/analytics/featureCatalog';

export type AgendaTone = 'urgent' | 'normal';

interface AgendaItemBase {
  type: AgendaItemType;
  title: string;
  reason: string;
  tone: AgendaTone;
  cta: string;
}

export interface AgendaLinkItem extends AgendaItemBase {
  kind: 'link';
  to: string;
  feature: FeatureName | null;
}

export interface AgendaPressItem extends AgendaItemBase {
  kind: 'press';
  type: 'press';
  press: PressView;
}

export type AgendaItem = AgendaLinkItem | AgendaPressItem;

export interface Agenda {
  items: AgendaItem[];
  pendingCount: number;
}

export type AgendaSource = Pick<
  HubSnapshot,
  'team' | 'weekCard' | 'press' | 'tradeProposals' | 'renewals' | 'draft' | 'job'
> & { firstGamePending: boolean; employedOffer?: EmployedOfferView | null | undefined };

export type AgendaRule = (source: AgendaSource) => AgendaItem | null;
