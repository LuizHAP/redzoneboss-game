import { useTheme } from 'next-themes';
import { useState } from 'react';

import { teamLogoForTheme } from './teamLogoForTheme';
import type { TeamMarkProps, TeamMarkSize } from './types';

import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { teamFullName } from '@game/lib/teamNames/teamNames';
import { cn } from '@game/lib/utils';

const SIZE_CLASSES: Record<TeamMarkSize, string> = {
  xs: 'h-3.5 w-3.5 border-2',
  sm: 'h-9 w-9 border-2 text-xs',
  md: 'h-14 w-14 border-2 text-lg',
  lg: 'h-[4.5rem] w-[4.5rem] border-[3px] text-2xl',
};

export function TeamMark({ team, size = 'md', className }: TeamMarkProps) {
  const teamText = useTeamTextColor();
  const label = teamFullName(team);
  const sizeClass = SIZE_CLASSES[size];
  const [brokenLogo, setBrokenLogo] = useState<string | null>(null);
  const { resolvedTheme } = useTheme();

  const logoUrl = team.logoUrl ?? null;
  if (logoUrl !== null && logoUrl !== '' && logoUrl !== brokenLogo) {
    return (
      <img
        src={teamLogoForTheme(logoUrl, resolvedTheme === 'dark')}
        alt={label}
        onError={() => setBrokenLogo(logoUrl)}
        className={cn('shrink-0 rounded-md border-0 object-contain', sizeClass, className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md font-display font-bold',
        size === 'xs' && 'rounded-[3px]',
        sizeClass,
        className
      )}
      style={{
        backgroundColor: team.primaryColor,
        borderColor: team.secondaryColor,
        color: teamText(team.secondaryColor, team.primaryColor),
      }}
    >
      {size !== 'xs' && team.abbreviation}
    </div>
  );
}
