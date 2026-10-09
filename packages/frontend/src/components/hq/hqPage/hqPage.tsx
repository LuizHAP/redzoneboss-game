import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { HqContent } from './components/hqContent/hqContent';
import { HqDevTools } from './components/hqDevTools/hqDevTools';
import { HqError } from './components/hqError/hqError';
import { HqNoSeason } from './components/hqNoSeason/hqNoSeason';
import { HqSkeleton } from './components/hqSkeleton/hqSkeleton';

import { useAdvanceToNextWeek } from '@/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';
import { useCareer } from '@/lib/career/careerProvider';

export function HqPage() {
  const navigate = useNavigate();
  const { snapshot, status, reload } = useCareer();
  const { advance, isAdvancing, advanceMessage, failure } = useAdvanceToNextWeek();
  const currentWeek = snapshot?.season?.currentWeek ?? null;

  const openGame = useCallback(
    (gameId: string) => {
      void navigate({ to: '/game/$gameId', params: { gameId } });
    },
    [navigate]
  );

  const advanceWeek = useCallback(async () => {
    if (currentWeek === null) return;
    const result = await advance({ week: currentWeek });
    if (result?.ok === true) await reload();
  }, [advance, currentWeek, reload]);

  const season = snapshot?.season ?? null;
  const weekCard = snapshot?.weekCard ?? null;
  const isLoading = status === 'loading' || status === 'idle';

  function renderState() {
    if (isLoading) return <HqSkeleton />;
    if (status === 'error') return <HqError onRetry={() => void reload()} />;
    if (!snapshot || !season || !weekCard) return <HqNoSeason onStarted={reload} />;
    return (
      <HqContent
        snapshot={{ ...snapshot, season, weekCard }}
        cardActions={{
          onOpenGame: openGame,
          onAdvance: () => void advanceWeek(),
          isAdvancing,
          advanceMessage,
          failure,
        }}
      />
    );
  }

  return (
    <div className="page" data-testid="dashboard-page">
      <main className="page-content">
        {renderState()}
        {!isLoading && <HqDevTools />}
      </main>
    </div>
  );
}
