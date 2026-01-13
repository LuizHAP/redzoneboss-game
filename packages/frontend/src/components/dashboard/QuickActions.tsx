import * as React from 'react';
import {
  Play,
  Calendar,
  TrendingUp,
  Users,
  Settings,
  FileText,
  Shuffle,
  RotateCcw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'default' | 'primary' | 'secondary';
}

interface Game {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  week: number;
  status: string;
}

interface OpponentInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
}

interface QuickActionsProps {
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  onPlayGame?: () => void;
  onViewSchedule?: () => void;
  onViewStandings?: () => void;
  onManageRoster?: () => void;
  onViewContracts?: () => void;
  onTrade?: () => void;
  onSettings?: () => void;
  onResetSeason?: () => void;
  nextGame?: Game | null;
  opponent?: OpponentInfo | null;
  isHome?: boolean;
}

export function QuickActions({
  teamPrimaryColor,
  onPlayGame,
  onViewSchedule,
  onViewStandings,
  onManageRoster,
  onViewContracts,
  onTrade,
  onSettings,
  onResetSeason,
  nextGame,
  opponent,
  isHome,
}: QuickActionsProps) {
  // Build game description
  const getGameDescription = () => {
    if (!nextGame || !opponent) {
      return 'No game available';
    }
    const location = isHome ? 'vs' : '@';
    return `Week ${nextGame.week}: ${location} ${opponent.abbreviation}`;
  };

  // Define quick actions
  const primaryActions: QuickAction[] = [
    {
      id: 'play-game',
      label: 'Play Game',
      description: nextGame && opponent ? getGameDescription() : 'Start the next game',
      icon: <Play className="h-6 w-6" />,
      onClick: onPlayGame,
      disabled: !onPlayGame,
      variant: 'primary',
    },
    {
      id: 'schedule',
      label: 'Schedule',
      description: 'View upcoming games',
      icon: <Calendar className="h-6 w-6" />,
      onClick: onViewSchedule,
      disabled: !onViewSchedule,
    },
    {
      id: 'standings',
      label: 'Standings',
      description: 'League standings',
      icon: <TrendingUp className="h-6 w-6" />,
      onClick: onViewStandings,
      disabled: !onViewStandings,
    },
  ];

  const managementActions: QuickAction[] = [
    {
      id: 'roster',
      label: 'Manage Roster',
      description: 'Edit depth chart & lineup',
      icon: <Users className="h-5 w-5" />,
      onClick: onManageRoster,
      disabled: !onManageRoster,
    },
    {
      id: 'contracts',
      label: 'Contracts',
      description: 'View player contracts',
      icon: <FileText className="h-5 w-5" />,
      onClick: onViewContracts,
      disabled: !onViewContracts,
    },
    {
      id: 'trade',
      label: 'Trade',
      description: 'Trade players',
      icon: <Shuffle className="h-5 w-5" />,
      onClick: onTrade,
      disabled: !onTrade,
    },
    {
      id: 'settings',
      label: 'Settings',
      description: 'Team settings',
      icon: <Settings className="h-5 w-5" />,
      onClick: onSettings,
      disabled: !onSettings,
    },
  ];

  // Development actions (only in development)
  const isDevelopment = process.env.NODE_ENV === 'development';
  const devActions: QuickAction[] = isDevelopment ? [
    {
      id: 'reset-season',
      label: 'Reset Season',
      description: 'Clear all games and stats (DEV ONLY)',
      icon: <RotateCcw className="h-5 w-5" />,
      onClick: onResetSeason,
      disabled: !onResetSeason,
      variant: 'secondary',
    },
  ] : [];

  return (
    <Card data-testid="quick-actions" className="md:col-span-2 lg:col-span-3">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Primary Actions - Large Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {primaryActions.map((action) => (
              <Button
                key={action.id}
                variant={action.id === 'play-game' ? 'gradient' : 'outline'}
                className="flex flex-col h-auto py-6 gap-2 relative overflow-hidden"
                disabled={action.disabled}
                onClick={action.onClick}
                data-testid={`action-${action.id}`}
              >
                <div
                  className="p-2 rounded-full"
                  style={{
                    backgroundColor: action.disabled ? undefined : `${teamPrimaryColor}15`,
                  }}
                >
                  {React.cloneElement(action.icon as React.ReactElement, {
                    style: action.disabled ? undefined : { color: action.id === 'play-game' ? undefined : teamPrimaryColor },
                  })}
                </div>
                <span className="font-medium">{action.label}</span>
                <span className="text-xs text-muted-foreground">{action.description}</span>
              </Button>
            ))}
          </div>

          {/* Management Actions - Smaller Buttons */}
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">Team Management</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {managementActions.map((action) => (
                <Button
                  key={action.id}
                  variant="outline"
                  className="flex flex-col h-auto py-4 gap-1.5"
                  disabled={action.disabled}
                  onClick={action.onClick}
                  data-testid={`action-${action.id}`}
                >
                  {action.icon}
                  <span className="text-xs">{action.label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Development Actions */}
          {devActions.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Development Tools</p>
              <div className="grid grid-cols-1 gap-2">
                {devActions.map((action) => (
                  <Button
                    key={action.id}
                    variant="destructive"
                    className="flex flex-row items-center justify-start h-auto py-3 gap-2"
                    disabled={action.disabled}
                    onClick={action.onClick}
                    data-testid={`action-${action.id}`}
                  >
                    {action.icon}
                    <div className="text-left">
                      <span className="text-sm font-medium">{action.label}</span>
                      <span className="text-xs text-muted-foreground block">{action.description}</span>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Coming Soon Notice */}
          <p className="text-xs text-muted-foreground text-center mt-2">
            More features coming soon!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default QuickActions;
