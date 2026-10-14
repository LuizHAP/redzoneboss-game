import { Home, Trophy, Users, Loader2 } from 'lucide-react';
import * as React from 'react';

import { Button } from '@game/components/ui/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@game/components/ui/dialog/dialog';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

interface Stadium {
  id: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
  surfaceType: 'grass' | 'turf';
  roofType: 'open' | 'dome' | 'retractable';
}

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  overallRating: number;
}

interface TeamDetails {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  stadium?: Stadium | null;
  roster?: Player[];
  stats?: {
    wins: number;
    losses: number;
    ties: number;
    divisionRank: number;
  };
}

interface TeamDetailsModalProps {
  team: TeamDetails | null;
  isOpen: boolean;
  isLoading?: boolean;
  onClose: () => void;
  onSelect: (teamId: string) => void;
}

/**
 * TeamDetailsModal displays expanded team information including:
 * - Stadium info and capacity
 * - Roster preview (key players)
 * - Current standings/stats
 */
const TeamDetailsModal: React.FC<TeamDetailsModalProps> = ({
  team,
  isOpen,
  isLoading = false,
  onClose,
  onSelect,
}) => {
  const teamText = useTeamTextColor();
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-w-3xl max-h-[90vh] overflow-y-auto gradient-bg p-0"
        data-testid="team-details-modal"
      >
        {isLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : team ? (
          <>
            {/* Header with team colors */}
            <DialogHeader
              className="relative p-6"
              style={{
                background: `linear-gradient(135deg, ${team.primaryColor}20 0%, ${team.secondaryColor}10 100%)`,
                borderBottom: `2px solid ${team.primaryColor}`,
              }}
            >
              <div className="flex items-center gap-4 sm:gap-6">
                {/* Team Logo */}
                <div
                  className="flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-xl text-2xl sm:text-4xl font-bold shadow-lg shrink-0"
                  style={{
                    backgroundColor: team.primaryColor,
                    color: teamText(team.secondaryColor, team.primaryColor),
                  }}
                >
                  {team.logoUrl ? (
                    <img
                      src={team.logoUrl}
                      alt={`${team.city} ${team.name} logo`}
                      className="h-full w-full object-contain rounded-xl"
                    />
                  ) : (
                    team.abbreviation
                  )}
                </div>

                {/* Team Name & Info */}
                <div className="min-w-0">
                  <DialogTitle
                    className="text-xl sm:text-3xl font-bold truncate"
                    style={{ color: teamText(team.primaryColor, undefined, 0.125) }}
                  >
                    {team.city} {team.name}
                  </DialogTitle>
                  <div className="mt-2 flex flex-wrap items-center gap-2 sm:gap-3">
                    <span
                      className="rounded-full px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm font-medium"
                      style={{
                        backgroundColor:
                          team.conference === 'AFC'
                            ? 'rgba(220, 53, 69, 0.2)'
                            : 'rgba(0, 123, 255, 0.2)',
                        color: team.conference === 'AFC' ? '#dc3545' : '#007bff',
                      }}
                    >
                      {team.conference}
                    </span>
                    <span className="text-sm text-muted-foreground">{team.division} Division</span>
                  </div>
                </div>
              </div>
            </DialogHeader>

            {/* Content Grid */}
            <div className="grid gap-4 sm:gap-6 p-4 sm:p-6 md:grid-cols-2">
              {/* Stadium Info */}
              <Card className="bg-background/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Home className="h-4 w-4 sm:h-5 sm:w-5" />
                    Stadium
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {team.stadium ? (
                    <div className="space-y-2">
                      <p className="font-medium text-foreground">{team.stadium.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {team.stadium.city}, {team.stadium.state}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                        <div className="rounded-lg bg-background/50 p-2">
                          <span className="text-muted-foreground text-xs">Capacity</span>
                          <p className="font-medium">{team.stadium.capacity.toLocaleString()}</p>
                        </div>
                        <div className="rounded-lg bg-background/50 p-2">
                          <span className="text-muted-foreground text-xs">Surface</span>
                          <p className="font-medium capitalize">{team.stadium.surfaceType}</p>
                        </div>
                        <div className="col-span-2 rounded-lg bg-background/50 p-2">
                          <span className="text-muted-foreground text-xs">Roof</span>
                          <p className="font-medium capitalize">{team.stadium.roofType}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Stadium info not available</p>
                  )}
                </CardContent>
              </Card>

              {/* Current Standings */}
              <Card className="bg-background/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
                    Standings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {team.stats ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-center gap-2 sm:gap-4 text-center">
                        <div className="rounded-lg bg-green-500/20 px-3 sm:px-4 py-2">
                          <span className="text-xl sm:text-2xl font-bold text-green-400">
                            {team.stats.wins}
                          </span>
                          <p className="text-xs text-muted-foreground">Wins</p>
                        </div>
                        <div className="rounded-lg bg-red-500/20 px-3 sm:px-4 py-2">
                          <span className="text-xl sm:text-2xl font-bold text-red-400">
                            {team.stats.losses}
                          </span>
                          <p className="text-xs text-muted-foreground">Losses</p>
                        </div>
                        {team.stats.ties > 0 && (
                          <div className="rounded-lg bg-yellow-500/20 px-3 sm:px-4 py-2">
                            <span className="text-xl sm:text-2xl font-bold text-yellow-400">
                              {team.stats.ties}
                            </span>
                            <p className="text-xs text-muted-foreground">Ties</p>
                          </div>
                        )}
                      </div>
                      <div className="text-center text-sm text-muted-foreground">
                        Division Rank: #{team.stats.divisionRank}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-sm text-muted-foreground">
                      <p>No season data yet</p>
                      <p className="mt-1">Start a new season to track standings</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Roster Preview */}
              <Card className="bg-background/50 md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                    Roster Preview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {team.roster && team.roster.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {team.roster.slice(0, 6).map((player) => (
                        <div
                          key={player.id}
                          className="flex items-center gap-2 sm:gap-3 rounded-lg bg-background/50 p-2"
                        >
                          <div
                            className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-xs sm:text-sm font-bold shrink-0"
                            style={{
                              backgroundColor: team.primaryColor,
                              color: teamText(team.secondaryColor, team.primaryColor),
                            }}
                          >
                            #{player.number}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-sm sm:text-base">
                              {player.firstName} {player.lastName}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{player.position}</span>
                              <span className="rounded bg-primary/20 px-1 text-primary">
                                {player.overallRating} OVR
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-sm text-muted-foreground">
                      Roster not available yet
                    </p>
                  )}
                  {team.roster && team.roster.length > 6 && (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                      +{team.roster.length - 6} more players
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Footer Actions */}
            <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-3 border-t border-border p-4 sm:p-6">
              <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button
                variant="gradient"
                onClick={() => onSelect(team.id)}
                data-testid="select-franchise-button"
                className="w-full sm:w-auto"
              >
                Select {team.city} {team.name}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <div className="flex min-h-[400px] items-center justify-center">
            <p className="text-muted-foreground">Team not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export { TeamDetailsModal, type TeamDetailsModalProps, type TeamDetails };
