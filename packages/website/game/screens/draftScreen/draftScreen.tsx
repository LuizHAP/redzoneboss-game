'use client';

import { BigBoard } from './components/bigBoard/bigBoard';
import { ClockPanel } from './components/clockPanel/clockPanel';
import { DraftHeader } from './components/draftHeader/draftHeader';
import { DraftViewTracker } from './components/draftViewTracker/draftViewTracker';
import { MyPicks } from './components/myPicks/myPicks';
import { PickFeed } from './components/pickFeed/pickFeed';
import { RookieClass } from './components/rookieClass/rookieClass';
import { TeamNeeds } from './components/teamNeeds/teamNeeds';
import type { DraftScreenProps } from './types';
import { useDraftActions } from './useDraftActions';

export function DraftScreen({ page, year }: DraftScreenProps) {
  const handlers = useDraftActions(page.currentPick?.overall ?? null);

  return (
    <div className="page" data-testid="draft-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <DraftViewTracker state={page.state} />
        <DraftHeader
          year={year}
          state={page.state}
          made={page.picksMade}
          total={page.totalPicks}
          classSize={page.classSize}
        />
        <ClockPanel page={page} handlers={handlers} />
        {handlers.error !== null && (
          <p
            role="alert"
            className="rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-500"
          >
            {handlers.error}
          </p>
        )}
        <div className="flex flex-wrap items-start gap-4">
          {page.state === 'complete' ? (
            <RookieClass picks={page.coachPicks} warning={page.rosterWarning?.active ?? null} />
          ) : (
            <BigBoard
              board={page.board}
              needs={page.rosterNeeds}
              canDraft={page.state === 'on_clock'}
              busy={handlers.busy}
              onDraft={handlers.onDraft}
            />
          )}
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
            <PickFeed feed={page.feed} />
            <MyPicks picks={page.coachPicks} clockOverall={page.currentPick?.overall ?? null} />
            <TeamNeeds needs={page.needs} rosterNeeds={page.rosterNeeds} />
          </div>
        </div>
      </main>
    </div>
  );
}
