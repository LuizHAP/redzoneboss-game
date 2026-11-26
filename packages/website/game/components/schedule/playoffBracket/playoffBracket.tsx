import { Loader2, Trophy } from 'lucide-react';
import { useState } from 'react';

import type { PlayoffBracketProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { BracketGrid } from '@game/components/schedule/bracketGrid/bracketGrid';
import { SeedingCard } from '@game/components/schedule/seedingCard/seedingCard';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { useDevelopmentToolsEnabled } from '@game/lib/developmentToolsProvider';
import { generatePlayoffs } from '@game/server/actions/season/generatePlayoffs';

export function PlayoffBracket({ seeding, bracket, seasonId, userTeamId }: PlayoffBracketProps) {
  const developmentTools = useDevelopmentToolsEnabled();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const afcSeeding = seeding?.afc ?? [];
  const nfcSeeding = seeding?.nfc ?? [];

  const handleGeneratePlayoffs = async () => {
    if (seasonId === undefined) return;

    setIsGenerating(true);
    setError(null);

    try {
      const result = await generatePlayoffs({ seasonId });
      if (!result.ok) {
        setError('Failed to generate playoff bracket');
      }
    } catch (err) {
      setError('Failed to generate playoff bracket');
      console.error('Error generating playoffs:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const hasPlayoffGames =
    bracket !== null &&
    (bracket.wildCard.length > 0 ||
      bracket.divisional.length > 0 ||
      bracket.conference.length > 0 ||
      bracket.superBowl.length > 0);
  const owner = userTeamId !== undefined ? { userTeamId } : {};

  return (
    <div className="flex flex-col gap-4" data-testid="playoff-bracket">
      {error !== null && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {(afcSeeding.length > 0 || nfcSeeding.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <SeedingCard conference="AFC" seeding={afcSeeding} {...owner} />
          <SeedingCard conference="NFC" seeding={nfcSeeding} {...owner} />
        </div>
      )}

      {!hasPlayoffGames && seasonId !== undefined && developmentTools && (
        <HqBlock title="Playoff bracket">
          <div className="flex flex-col items-center gap-1.5 py-6 text-center">
            <Trophy className="mb-2 h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <p className="font-display text-lg font-semibold uppercase">Ready for Playoffs?</p>
            <p className="max-w-xl text-sm text-muted-foreground">
              Generate the playoff bracket based on current standings. The top 7 teams from each
              conference will compete for the championship.
            </p>
            <Button
              className="mt-4"
              onClick={() => {
                void handleGeneratePlayoffs();
              }}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Trophy className="mr-2 h-4 w-4" />
                  Generate Playoff Bracket
                </>
              )}
            </Button>
          </div>
        </HqBlock>
      )}

      {hasPlayoffGames && bracket !== null && (
        <HqBlock title="Playoff bracket" bodyClassName="p-0">
          <BracketGrid bracket={bracket} {...owner} className="rounded-none border-0" />
        </HqBlock>
      )}
    </div>
  );
}
