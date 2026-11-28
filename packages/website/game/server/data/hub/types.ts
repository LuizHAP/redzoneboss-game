import type { HubSnapshot } from '@endzone/shared/types/hub';

import type { Agenda } from './agenda/types';

export type HubRead = HubSnapshot & { agenda: Agenda };
