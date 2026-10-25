import * as React from 'react';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

interface TeamCardProps {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  isSelected?: boolean;
  onClick?: () => void;
}

/**
 * TeamCard component displays an NFL team with its colors, logo placeholder, and basic info.
 * Click to select or view more details about the team.
 */
// The card's dark gradient, at its lightest (over a white page)
const CARD_GRADIENT = '#2d3751';

const TeamCard = React.forwardRef<HTMLDivElement, TeamCardProps>(
  (
    {
      id,
      name,
      city,
      abbreviation,
      conference,
      division,
      primaryColor,
      secondaryColor,
      logoUrl,
      isSelected = false,
      onClick,
    },
    ref
  ) => {
    const teamText = useTeamTextColor();
    return (
      <Card
        ref={ref}
        data-testid={`team-card-${id}`}
        className={cn(
          'cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg',
          'border-2',
          isSelected
            ? 'ring-2 ring-endzone-primary ring-offset-2 ring-offset-background'
            : 'hover:border-opacity-80'
        )}
        style={{
          borderColor: isSelected ? primaryColor : 'transparent',
          background: `linear-gradient(135deg, rgba(26, 26, 46, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%)`,
        }}
        onClick={onClick}
      >
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div data-testid={`team-logo-${id}`}>
              <TeamMark
                team={{ city, name, abbreviation, primaryColor, secondaryColor, logoUrl }}
                className="h-16 w-16 text-2xl"
              />
            </div>
            {/* Conference/Division Badge */}
            <div className="flex flex-col items-end gap-1">
              <span
                className="rounded-full px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor:
                    conference === 'AFC' ? 'rgba(220, 53, 69, 0.2)' : 'rgba(0, 123, 255, 0.2)',
                  color: conference === 'AFC' ? '#dc3545' : '#007bff',
                }}
              >
                {conference}
              </span>
              <span className="text-xs text-muted-foreground">{division}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <CardTitle className="text-lg" style={{ color: teamText(primaryColor, CARD_GRADIENT) }}>
            {name}
          </CardTitle>
          <p className="text-sm text-muted-foreground">{city}</p>
        </CardContent>
      </Card>
    );
  }
);
TeamCard.displayName = 'TeamCard';

export { TeamCard, type TeamCardProps };
