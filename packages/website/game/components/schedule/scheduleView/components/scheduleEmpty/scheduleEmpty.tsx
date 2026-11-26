import { AlertCircle, Loader2, Play, Trophy } from 'lucide-react';
import { useState } from 'react';

import type { ScheduleEmptyProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { useDevelopmentToolsEnabled } from '@game/lib/developmentToolsProvider';
import { createSeason } from '@game/server/actions/season/createSeason';

export function ScheduleEmpty({ hasSeason }: ScheduleEmptyProps) {
  const developmentTools = useDevelopmentToolsEnabled();
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleCreateSeason = async () => {
    setIsGenerating(true);
    try {
      const result = await createSeason();
      if (!result.ok) {
        setError('Failed to create season');
      }
    } catch (err) {
      setError('Failed to create season');
      console.error('Error creating season:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col gap-4" data-testid="schedule-view">
      {error !== null && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <HqBlock title="Season schedule">
        <div className="flex flex-col items-center gap-1.5 py-8 text-center">
          <Trophy className="mb-2 h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="font-display text-lg font-semibold uppercase">
            {hasSeason ? 'Season Not Started' : 'No Active Season'}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasSeason
              ? 'Generate the schedule to start the season with games for all teams.'
              : 'Start a new season to generate a 16-game schedule for all teams.'}
          </p>
          {developmentTools && (
            <Button
              className="mt-4"
              onClick={() => {
                void handleCreateSeason();
              }}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Season...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  {hasSeason ? 'Generate Schedule' : 'Start New Season'}
                </>
              )}
            </Button>
          )}
        </div>
      </HqBlock>
    </div>
  );
}
