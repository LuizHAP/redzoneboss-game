import { useRouterState } from '@tanstack/react-router';

import { CareerBarPlaceholder } from './components/careerBarPlaceholder/careerBarPlaceholder';
import { CareerTabs } from './components/careerTabs/careerTabs';
import { seasonLine } from './seasonLine';

import { TeamMark } from '@/components/team/teamMark/teamMark';
import { TEAM_TINT_CLASS, teamTint } from '@/components/team/teamMark/teamTint';
import { isCareerPath } from '@/lib/career/careerPaths';
import { useCareer } from '@/lib/career/careerProvider';
import { useFranchise } from '@/lib/franchise';

export function CareerBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { selectedFranchise } = useFranchise();
  const { snapshot, status } = useCareer();

  if (!isCareerPath(pathname) || !selectedFranchise) return null;

  const identity = status === 'ready' ? snapshot : null;
  const season = identity?.season ?? null;

  return (
    <div
      data-testid="career-bar"
      className={`sticky top-14 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 ${TEAM_TINT_CLASS}`}
      style={{ backgroundImage: identity ? teamTint(identity.team.primaryColor) : undefined }}
    >
      <div className="flex flex-col px-4 sm:min-h-14 sm:flex-row sm:items-stretch sm:justify-between">
        {(status === 'loading' || status === 'idle') && <CareerBarPlaceholder />}
        {identity && (
          <div className="flex min-w-0 items-center gap-3 pb-1 pt-3 sm:py-2.5">
            <TeamMark team={identity.team} size="sm" />
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold uppercase leading-tight">
                {identity.team.city} {identity.team.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {seasonLine(season, identity.weekCard, identity.record)}
              </p>
            </div>
          </div>
        )}
        <CareerTabs />
      </div>
    </div>
  );
}
