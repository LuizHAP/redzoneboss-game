'use client';

import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useSyncExternalStore, type ReactNode } from 'react';

import { GameAnalyticsIdentity } from './components/gameAnalyticsIdentity/gameAnalyticsIdentity';
import { GameHeader } from './components/gameHeader/gameHeader';
import { GameSessionGuard } from './components/gameSessionGuard/gameSessionGuard';
import { PlaySessionTracker } from './components/playSessionTracker/playSessionTracker';

import { CareerBar } from '@game/components/career/careerBar/careerBar';
import { AuthProvider } from '@game/lib/auth';
import { CareerProvider } from '@game/lib/career/careerProvider';
import { DevelopmentToolsProvider } from '@game/lib/developmentToolsProvider';
import { FranchiseProvider, type SelectedFranchise } from '@game/lib/franchise';
import { OnboardingProvider } from '@game/lib/onboarding';

const subscribeToNothing = () => () => {};

// The game reads the session, localStorage and the browser's APIs as it renders, so it renders
// only in the browser; on the server the shell is an empty frame.
function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );
}

export function GameShell({
  team,
  isAdmin,
  username,
  children,
}: {
  team: SelectedFranchise | null;
  isAdmin: boolean;
  username: string | null;
  children: ReactNode;
}) {
  const isMounted = useIsMounted();

  if (!isMounted) {
    return null;
  }

  return (
    <AuthProvider>
      <GameAnalyticsIdentity />
      <PlaySessionTracker />
      <FranchiseProvider team={team}>
        <OnboardingProvider>
          <NuqsAdapter>
            <GameHeader isAdmin={isAdmin} username={username} />
            <DevelopmentToolsProvider isAdmin={isAdmin} username={username ?? ''}>
              <CareerProvider>
                <CareerBar />
                <GameSessionGuard>{children}</GameSessionGuard>
              </CareerProvider>
            </DevelopmentToolsProvider>
          </NuqsAdapter>
        </OnboardingProvider>
      </FranchiseProvider>
    </AuthProvider>
  );
}
