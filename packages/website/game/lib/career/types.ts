import type { HubSnapshot } from '@endzone/shared/types/hub';

export type CareerStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CareerContextValue {
  snapshot: HubSnapshot | null;
  status: CareerStatus;
  error: string | null;
  reload: () => Promise<void>;
}

export type PublishCareerHub = (snapshot: HubSnapshot | null) => void;
