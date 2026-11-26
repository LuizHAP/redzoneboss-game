'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import type { ScheduleScreenProps, ScheduleTab } from './types';

import { PlayoffBracket } from '@game/components/schedule/playoffBracket/playoffBracket';
import { ScheduleView } from '@game/components/schedule/scheduleView/scheduleView';
import { Tabs, TabsContent } from '@game/components/ui/tabs/tabs';
import {
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@game/components/ui/underlineTabs/underlineTabs';
import { useFranchise } from '@game/lib/franchise';

export function ScheduleScreen({
  season,
  week,
  games,
  seeding,
  bracket,
  calendar,
}: ScheduleScreenProps) {
  const { selectedFranchise, isLoading: isFranchiseLoading } = useFranchise();
  const [activeTab, setActiveTab] = useState<ScheduleTab>(
    season?.status === 'playoffs' || season?.status === 'completed' ? 'playoffs' : 'schedule'
  );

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
      <main className="page-content mx-auto w-full max-w-7xl">
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as ScheduleTab)}
          className="flex flex-col gap-4"
        >
          <UnderlineTabsList aria-label="Season part">
            <UnderlineTabsTrigger value="schedule">Regular Season</UnderlineTabsTrigger>
            <UnderlineTabsTrigger value="playoffs">Playoffs</UnderlineTabsTrigger>
          </UnderlineTabsList>

          <TabsContent value="schedule" className="mt-0">
            <ScheduleView
              season={season}
              selectedWeek={week}
              games={games}
              teamId={selectedFranchise.id}
              calendar={calendar}
            />
          </TabsContent>

          <TabsContent value="playoffs" className="mt-0">
            <PlayoffBracket seeding={seeding} bracket={bracket} userTeamId={selectedFranchise.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
