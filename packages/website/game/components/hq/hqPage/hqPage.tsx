import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

import { HqAdminTools } from './components/hqAdminTools/hqAdminTools';
import { HqContent } from './components/hqContent/hqContent';
import { HqError } from './components/hqError/hqError';
import { HqNoSeason } from './components/hqNoSeason/hqNoSeason';
import { HqSkeleton } from './components/hqSkeleton/hqSkeleton';
import type { HqPageProps } from './types';

import { WeekRecap } from '@game/components/hq/weekRecap/weekRecap';
import { useAdvanceToNextWeek } from '@game/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek';
import { useFreshCentral } from '@game/hooks/useFreshCentral/useFreshCentral';
import { useSimulateRest } from '@game/hooks/useSimulateRest/useSimulateRest';
import { useWeekRecap } from '@game/hooks/useWeekRecap/useWeekRecap';
import { useCareer } from '@game/lib/career/careerProvider';
import { gamePaths } from '@game/navigation/gamePaths';
import type { Agenda } from '@game/server/data/hub/agenda/types';

const NO_AGENDA: Agenda = { items: [], pendingCount: 0 };

export function HqPage({
  bracket,
  agenda,
  employedOffer,
  readId,
  seasonCard,
  league = null,
}: HqPageProps) {
  const router = useRouter();
  const { restored } = useFreshCentral(readId);
  const { snapshot, status, reload } = useCareer();
  const { advance, isAdvancing, advanceMessage, failure } = useAdvanceToNextWeek();
  const recap = useWeekRecap(snapshot?.recap ?? null, snapshot?.team.id ?? '');
  const rest = useSimulateRest({
    totalWeeks: snapshot?.season?.totalWeeks ?? 0,
    onFinished: () => void reload(),
  });

  const openGame = useCallback(
    (gameId: string) => {
      router.push(gamePaths.game(gameId));
    },
    [router]
  );

  const advanceWeek = useCallback(async () => {
    const week = snapshot?.season?.currentWeek;
    if (week === undefined) return;
    const games = (snapshot?.weekGames ?? []).map(({ id, status, playoffRound }) => ({
      id,
      status,
      playoffRound,
    }));
    const result = await advance({ week, games });
    if (result?.ok === true) router.replace(gamePaths.dashboardRecap(week));
  }, [advance, snapshot, router]);

  const season = snapshot?.season ?? null;
  const weekCard = snapshot?.weekCard ?? null;
  const isLoading = status === 'loading' || status === 'idle';

  function renderState() {
    if (isLoading || restored) return <HqSkeleton />;
    if (status === 'error') return <HqError onRetry={() => void reload()} />;
    if (!snapshot || !season || !weekCard) return <HqNoSeason onStarted={reload} />;
    return (
      <HqContent
        snapshot={{ ...snapshot, season, weekCard }}
        agenda={agenda ?? NO_AGENDA}
        employedOffer={employedOffer ?? null}
        readId={readId}
        bracket={bracket}
        seasonCard={seasonCard}
        league={league}
        cardActions={{
          onOpenGame: openGame,
          onAdvance: () => void advanceWeek(),
          isAdvancing,
          advanceMessage,
          failure,
          playoff: {
            onSimulateRest: () => void rest.simulateRest(season.currentWeek),
            onWatch: () => router.push(gamePaths.watchRound),
            onRetry: () => void rest.retry(),
            isSimulating: rest.isSimulating,
            progress: rest.progress,
            failure: rest.failure,
          },
        }}
      />
    );
  }

  return (
    <div className="page" data-testid="dashboard-page">
      <main className="page-content">
        {renderState()}
        {!isLoading && <HqAdminTools />}
        {recap.recap && snapshot && (
          <WeekRecap
            recap={recap.recap}
            teamId={snapshot.team.id}
            open={recap.open}
            onContinue={recap.close}
          />
        )}
      </main>
    </div>
  );
}
