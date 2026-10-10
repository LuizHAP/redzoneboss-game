import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

import { HqContent } from './components/hqContent/hqContent';
import { HqDevTools } from './components/hqDevTools/hqDevTools';
import { HqError } from './components/hqError/hqError';
import { HqNoSeason } from './components/hqNoSeason/hqNoSeason';
import { HqSkeleton } from './components/hqSkeleton/hqSkeleton';

import { useAdvanceToNextWeek } from '@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';
import { useCareer } from '@game/lib/career/careerProvider';
import { gamePaths } from '@game/navigation/gamePaths';

export function HqPage() {
  const router = useRouter();
  const { snapshot, status, reload } = useCareer();
  const { advance, isAdvancing, advanceMessage, failure } = useAdvanceToNextWeek();
  const currentWeek = snapshot?.season?.currentWeek ?? null;

  const openGame = useCallback(
    (gameId: string) => {
      router.push(gamePaths.game(gameId));
    },
    [router]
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
