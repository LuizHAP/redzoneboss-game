/**
 * TeamDisplay Component
 *
 * Displays a team card with logo, name, and optional winner indicator.
 */

import type { TeamDisplayInfo } from '../../types';

import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

interface TeamDisplayProps {
  team: TeamDisplayInfo;
  isWinner: boolean;
  label: string;
}

export function TeamDisplay({ team, isWinner, label }: TeamDisplayProps) {
  const teamText = useTeamTextColor();
  return (
    <div
      className={cn(
        'flex flex-col items-center p-4 rounded-lg transition-all duration-500',
        isWinner ? 'bg-primary/20 ring-2 ring-primary scale-105' : 'bg-muted/30'
      )}
    >
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mb-2"
        style={{
          backgroundColor: team.primaryColor,
          color: teamText(team.secondaryColor, team.primaryColor),
        }}
      >
        {team.abbreviation}
      </div>
      <div className="text-sm font-medium">{team.city}</div>
      <div className="text-lg font-bold">{team.name}</div>
      {isWinner && (
        <div className="mt-2 px-3 py-1 bg-primary text-primary-foreground text-xs font-medium rounded-full">
          {label}
        </div>
      )}
    </div>
  );
}
