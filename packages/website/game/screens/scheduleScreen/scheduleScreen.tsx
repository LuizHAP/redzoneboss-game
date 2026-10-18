'use client';

import { Loader2, Home, Calendar, Trophy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';

import { PlayoffBracket } from '@game/components/schedule/playoffBracket';
import { ScheduleView } from '@game/components/schedule/scheduleView';
import { Button } from '@game/components/ui/button/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@game/components/ui/tabs/tabs';
import { useFranchise } from '@game/lib/franchise';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { gamePaths } from '@game/navigation/gamePaths';
import type { ScheduleGame } from '@game/server/data/schedule/types';
import type {
  CurrentSeason,
  PlayoffBracketRead,
  PlayoffSeedingRead,
} from '@game/server/data/season/types';

interface ScheduleScreenProps {
  season: CurrentSeason | null;
  week: number;
  games: ScheduleGame[];
  seeding: PlayoffSeedingRead | null;
  bracket: PlayoffBracketRead | null;
}

export function ScheduleScreen({ season, week, games, seeding, bracket }: ScheduleScreenProps) {
  const teamText = useTeamTextColor();
  const router = useRouter();
  const { selectedFranchise, isLoading: isFranchiseLoading } = useFranchise();
  const [activeTab, setActiveTab] = React.useState<'schedule' | 'playoffs'>('schedule');

  // Loading state
  if (isFranchiseLoading || !selectedFranchise) {
    return (
      <div className="page">
        <main className="page-content">
          <div className="loading">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="page" data-testid="schedule-page">
      {/* Header with team colors */}
      <header
        className="page-header relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${selectedFranchise.primaryColor}30 0%, ${selectedFranchise.secondaryColor}15 100%)`,
          borderBottom: `3px solid ${selectedFranchise.primaryColor}`,
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Team Logo */}
            <div
              className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-xl text-2xl sm:text-3xl font-bold shadow-lg shrink-0"
              style={{
                backgroundColor: selectedFranchise.primaryColor,
                color: teamText(selectedFranchise.secondaryColor, selectedFranchise.primaryColor),
              }}
            >
              {selectedFranchise.logoUrl ? (
                <img
                  src={selectedFranchise.logoUrl}
                  alt={`${selectedFranchise.city} ${selectedFranchise.name} logo`}
                  className="h-full w-full object-contain rounded-xl"
                />
              ) : (
                selectedFranchise.abbreviation
              )}
            </div>

            {/* Team Info */}
            <div>
              <h1
                className="page-title"
                style={{ color: teamText(selectedFranchise.primaryColor, undefined, 0.19) }}
              >
                Season Schedule
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-muted-foreground">
                  {selectedFranchise.city} {selectedFranchise.name}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor:
                      selectedFranchise.conference === 'AFC'
                        ? 'rgba(220, 53, 69, 0.2)'
                        : 'rgba(0, 123, 255, 0.2)',
                    color: selectedFranchise.conference === 'AFC' ? '#dc3545' : '#007bff',
                  }}
                >
                  {selectedFranchise.conference} {selectedFranchise.division}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                router.push(gamePaths.dashboard);
              }}
            >
              <Home className="h-4 w-4 mr-1" />
              Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="page-content">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'schedule' | 'playoffs')}>
          <TabsList className="mb-4">
            <TabsTrigger value="schedule" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Regular Season
            </TabsTrigger>
            <TabsTrigger value="playoffs" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Playoffs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schedule">
            <ScheduleView
              season={season}
              selectedWeek={week}
              games={games}
              teamId={selectedFranchise.id}
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
            />
          </TabsContent>

          <TabsContent value="playoffs">
            <PlayoffBracket
              seeding={seeding}
              bracket={bracket}
              teamPrimaryColor={selectedFranchise.primaryColor}
              teamSecondaryColor={selectedFranchise.secondaryColor}
              userTeamId={selectedFranchise.id}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
