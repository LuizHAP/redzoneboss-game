'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useAuth } from '@game/lib/auth';
import { useFranchise } from '@game/lib/franchise';
import { gamePaths } from '@game/navigation/gamePaths';

export function EntryScreen() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { hasSelectedFranchise, isLoading: isFranchiseLoading, isAuthenticated } = useFranchise();

  // Right after sign-in the franchise context still holds the signed-out state for one render;
  // isAuthenticated flips only once it starts loading this user's franchise.
  const isFranchiseKnown = !isFranchiseLoading && isAuthenticated;

  useEffect(() => {
    if (isAuthLoading) return;
    if (user === null) {
      router.replace(gamePaths.login);
      return;
    }
    if (!isFranchiseKnown) return;
    router.replace(hasSelectedFranchise ? gamePaths.dashboard : gamePaths.franchise);
  }, [isAuthLoading, user, isFranchiseKnown, hasSelectedFranchise, router]);

  return (
    <div className="page">
      <main className="page-content">
        <div className="loading">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </main>
    </div>
  );
}
