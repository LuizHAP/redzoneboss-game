import { fieldPercent } from '@game/lib/gamePlay/fieldScale';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

export interface EndZoneProps {
  side: 'left' | 'right';
  team: TeamInfo | null;
}

const FALLBACK = { primaryColor: '#1a1a2e', secondaryColor: '#ffffff', abbreviation: 'TEAM' };

/** An end zone in its team's color, the team's name across it and the goalpost on the end line. */
export function EndZone({ side, team }: EndZoneProps) {
  const teamText = useTeamTextColor();
  const { primaryColor, secondaryColor, abbreviation } = team ?? FALLBACK;
  const left = side === 'left';

  return (
    <div
      data-testid={`end-zone-${side}`}
      className={cn(
        'absolute inset-y-0 flex items-center justify-center transition-colors duration-500',
        left ? 'left-0' : 'right-0'
      )}
      style={{ width: fieldPercent(0), backgroundColor: primaryColor }}
    >
      <span
        className={cn(
          'whitespace-nowrap pl-[0.25em] font-display font-bold leading-none tracking-[0.25em] opacity-95',
          left ? '-rotate-90' : 'rotate-90'
        )}
        style={{
          color: teamText(secondaryColor, primaryColor),
          fontSize: 'min(calc(100cqw / 24), 26cqh)',
        }}
      >
        {abbreviation}
      </span>
      <div
        data-testid="goalpost"
        className={cn(
          'absolute top-[44%] h-[12%] w-[3px] rounded-sm sm:w-1',
          left ? 'left-px' : 'right-px'
        )}
        style={{ backgroundColor: '#fbbf24' }}
      >
        <div className="absolute left-1/2 top-1/2 h-[6px] w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0f0505] bg-[#fbbf24]" />
      </div>
    </div>
  );
}
