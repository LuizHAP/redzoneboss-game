import type { HubSnapshot } from '@endzone/shared/types/hub';

export interface HubEnvelope {
  success: boolean;
  data?: HubSnapshot;
  error?: { message?: string; statusCode?: number };
}
