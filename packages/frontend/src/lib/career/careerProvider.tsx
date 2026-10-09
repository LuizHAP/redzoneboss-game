import type { HubSnapshot } from '@endzone/shared/types/hub';
import { useRouterState } from '@tanstack/react-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { isCareerPath } from './careerPaths';
import type { CareerContextValue, CareerStatus } from './types';

import { useFranchise } from '@/lib/franchise';
import { fetchHubSnapshot } from '@/services/hubApi/hubApi';

const CareerContext = createContext<CareerContextValue | undefined>(undefined);

export function CareerProvider({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { selectedFranchise } = useFranchise();
  const teamId = selectedFranchise?.id ?? null;

  const [snapshot, setSnapshot] = useState<HubSnapshot | null>(null);
  const [failure, setFailure] = useState<{ teamId: string; message: string } | null>(null);

  const teamIdRef = useRef(teamId);
  useEffect(() => {
    teamIdRef.current = teamId;
  }, [teamId]);

  const settle = useCallback(
    (requested: string, request: Promise<HubSnapshot>) =>
      request.then(
        (data) => {
          if (teamIdRef.current !== requested) return;
          setSnapshot(data);
          setFailure(null);
        },
        (err: unknown) => {
          if (teamIdRef.current !== requested) return;
          setFailure({
            teamId: requested,
            message: err instanceof Error ? err.message : String(err),
          });
        }
      ),
    []
  );

  const reload = useCallback(async () => {
    const requested = teamIdRef.current;
    if (requested === null) return;
    setFailure(null);
    await settle(requested, fetchHubSnapshot(requested));
  }, [settle]);

  useEffect(() => {
    if (teamId === null || !isCareerPath(pathname)) return;
    void settle(teamId, fetchHubSnapshot(teamId));
  }, [pathname, teamId, settle]);

  const value = useMemo<CareerContextValue>(() => {
    if (teamId === null) return { snapshot: null, status: 'idle', error: null, reload };
    const current = snapshot?.team.id === teamId ? snapshot : null;
    const error = failure?.teamId === teamId ? failure.message : null;
    const status: CareerStatus = error !== null ? 'error' : current ? 'ready' : 'loading';
    return { snapshot: current, status, error, reload };
  }, [teamId, snapshot, failure, reload]);

  return <CareerContext.Provider value={value}>{children}</CareerContext.Provider>;
}

export function useCareer(): CareerContextValue {
  const context = useContext(CareerContext);
  if (context === undefined) {
    throw new Error('useCareer must be used within a CareerProvider');
  }
  return context;
}
