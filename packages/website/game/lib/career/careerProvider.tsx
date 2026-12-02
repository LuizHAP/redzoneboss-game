import type { HubSnapshot } from '@endzone/shared/types/hub';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { CareerContextValue, CareerStatus, PublishCareerHub } from './types';

import { useFranchise } from '@game/lib/franchise';

const CareerContext = createContext<CareerContextValue | undefined>(undefined);
const PublishContext = createContext<PublishCareerHub | undefined>(undefined);

// A career page reads the hub on the server and hands it here (careerHub.tsx); undefined until one
// has, null when the page found none.
export function CareerProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { selectedFranchise } = useFranchise();
  const teamId = selectedFranchise?.id ?? null;
  const [published, setPublished] = useState<HubSnapshot | null | undefined>(undefined);

  const reload = useCallback(async () => {
    router.refresh();
  }, [router]);

  const value = useMemo<CareerContextValue>(() => {
    if (teamId === null) return { snapshot: null, status: 'idle', error: null, reload };
    if (published === null) {
      return { snapshot: null, status: 'error', error: 'The Central could not be read.', reload };
    }
    const current = published?.team.id === teamId ? published : null;
    const status: CareerStatus = current ? 'ready' : 'loading';
    return { snapshot: current, status, error: null, reload };
  }, [teamId, published, reload]);

  return (
    <PublishContext.Provider value={setPublished}>
      <CareerContext.Provider value={value}>{children}</CareerContext.Provider>
    </PublishContext.Provider>
  );
}

export function useCareer(): CareerContextValue {
  const context = useContext(CareerContext);
  if (context === undefined) {
    throw new Error('useCareer must be used within a CareerProvider');
  }
  return context;
}

export function usePublishCareerHub(): PublishCareerHub {
  const publish = useContext(PublishContext);
  if (publish === undefined) {
    throw new Error('usePublishCareerHub must be used within a CareerProvider');
  }
  return publish;
}

export function useOptionalCareer(): CareerContextValue | undefined {
  return useContext(CareerContext);
}
