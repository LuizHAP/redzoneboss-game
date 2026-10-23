import type { CoinFaceProps } from '../../types';

import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { teamFullName } from '@game/lib/teamNames/teamNames';

/** One face of the coin: the team's logo on a gold rim, or its abbreviation on its colors. */
export function CoinFace({ team, side }: CoinFaceProps) {
  const teamText = useTeamTextColor();
  const logo = team.logoUrl !== undefined && team.logoUrl !== '' ? team.logoUrl : null;

  return (
    <div
      data-testid={`coin-face-${side}`}
      className="absolute inset-0 flex items-center justify-center rounded-full border-[5px] border-[#c9a227] shadow-[inset_0_0_0_3px_rgba(255,255,255,0.35)]"
      style={{
        backfaceVisibility: 'hidden',
        transform: side === 'away' ? 'rotateX(180deg)' : undefined,
        backgroundColor: logo === null ? team.primaryColor : '#f4e3a1',
      }}
    >
      {logo === null ? (
        <span
          className="font-display text-3xl font-bold tracking-wide"
          style={{ color: teamText(team.secondaryColor, team.primaryColor) }}
        >
          {team.abbreviation}
        </span>
      ) : (
        <img src={logo} alt={teamFullName(team)} className="h-[72%] w-[72%] object-contain" />
      )}
    </div>
  );
}
