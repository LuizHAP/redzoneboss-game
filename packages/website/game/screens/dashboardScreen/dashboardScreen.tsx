'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { HqPage } from '@game/components/hq/hqPage/hqPage';
import { useFranchise } from '@game/lib/franchise';
import { gamePaths } from '@game/navigation/gamePaths';

export function DashboardScreen() {
  const router = useRouter();
  const { selectedFranchise, isLoading: isFranchiseLoading } = useFranchise();

  useEffect(() => {
    if (!isFranchiseLoading && !selectedFranchise) {
      router.push(gamePaths.franchise);
    }
  }, [isFranchiseLoading, selectedFranchise, router]);

  if (isFranchiseLoading || !selectedFranchise) {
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

  return <HqPage />;
}
