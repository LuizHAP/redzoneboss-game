import type { HubSnapshot } from '@endzone/shared/types/hub';
import type { EmployedOfferView } from '@endzone/shared/types/job';

import type { Agenda } from './agenda/types';

export type HubRead = HubSnapshot & { agenda: Agenda; employedOffer: EmployedOfferView | null };
