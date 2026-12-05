import { useTheme } from 'next-themes';
import * as React from 'react';

import { teamLogoForTheme } from '@game/components/team/teamMark/teamLogoForTheme';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import { teamFullName } from '@game/lib/teamNames/teamNames';

export function TeamLogo({ team }: { team: TeamInfo }) {
  const { resolvedTheme } = useTheme();
  const [broken, setBroken] = React.useState(false);

  if (team.logoUrl === undefined || team.logoUrl === '' || broken) return <>{team.abbreviation}</>;

  return (
    <img
      data-testid="team-line-logo"
      src={teamLogoForTheme(team.logoUrl, resolvedTheme === 'dark')}
      alt={teamFullName(team)}
      onError={() => setBroken(true)}
      className="inline-block h-[1em] w-[1em] object-contain align-[-0.15em]"
    />
  );
}
