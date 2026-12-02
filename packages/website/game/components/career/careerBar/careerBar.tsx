import { usePathname } from 'next/navigation';

import { CareerBarPlaceholder } from './components/careerBarPlaceholder/careerBarPlaceholder';
import { CareerTabs } from './components/careerTabs/careerTabs';
import { seasonLine } from './seasonLine';

import { WorldSwitch } from '@game/components/leagues/worldSwitch/worldSwitch';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { TEAM_TINT_CLASS, teamTint } from '@game/components/team/teamMark/teamTint';
import { isCareerPath } from '@game/lib/career/careerPaths';
import { useCareer } from '@game/lib/career/careerProvider';
import { useFranchise } from '@game/lib/franchise';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { teamFullName } from '@game/lib/teamNames/teamNames';

export function CareerBar() {
  const pathname = usePathname();
  const { selectedFranchise } = useFranchise();
  const { snapshot, status } = useCareer();
  const { conferenceNames } = useLeagueIdentity();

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
                {teamFullName(identity.team)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {seasonLine(
                  season,
                  identity.weekCard,
                  identity.record,
                  {
                    seed: identity.playoffs?.teamSeed ?? null,
                    conference: conferenceNames[identity.team.conference],
                  },
                  identity.draft?.state
                )}
              </p>
            </div>
          </div>
        )}
        {identity?.league != null && (
          <div className="flex items-center py-1 sm:py-2.5">
            <WorldSwitch active="league" leagueName="" />
          </div>
        )}
        <CareerTabs
          showDraft={identity?.draft != null}
          showRenewals={identity?.renewals != null}
          league={identity?.league != null}
        />
      </div>
    </div>
  );
}
