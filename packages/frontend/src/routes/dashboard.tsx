import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

import { HqPage } from '@/components/hq/hqPage/hqPage';
import { useFranchise } from '@/lib/franchise';

export const Route = createFileRoute('/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const { selectedFranchise, isLoading: isFranchiseLoading } = useFranchise();

  useEffect(() => {
    if (!isFranchiseLoading && !selectedFranchise) {
      void navigate({ to: '/franchise', search: {} });
    }
  }, [isFranchiseLoading, selectedFranchise, navigate]);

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
