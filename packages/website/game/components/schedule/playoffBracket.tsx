import { Loader2, Trophy } from 'lucide-react';
import * as React from 'react';

import { BracketGrid } from '@game/components/schedule/bracketGrid/bracketGrid';
import { SeedingCard } from '@game/components/schedule/seedingCard/seedingCard';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { Card, CardContent } from '@game/components/ui/card/card';
import { developmentToolsEnabled } from '@game/lib/developmentTools';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { generatePlayoffs } from '@game/server/actions/season/generatePlayoffs';
import type { PlayoffBracketRead, PlayoffSeedingRead } from '@game/server/data/season/types';

interface PlayoffBracketProps {
  seeding: PlayoffSeedingRead | null;
  bracket: PlayoffBracketRead | null;
  seasonId?: string;
  teamPrimaryColor?: string;
  userTeamId?: string;
}

export function PlayoffBracket({
  seeding,
  bracket,
  seasonId,
  teamPrimaryColor = '#3b82f6',
  userTeamId,
}: PlayoffBracketProps) {
  const teamText = useTeamTextColor();
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const afcSeeding = seeding?.afc ?? [];
  const nfcSeeding = seeding?.nfc ?? [];

  const handleGeneratePlayoffs = async () => {
    if (!seasonId) return;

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
    bracket &&
    (bracket.wildCard.length > 0 ||
      bracket.divisional.length > 0 ||
      bracket.conference.length > 0 ||
      bracket.superBowl.length > 0);

  return (
    <div className="space-y-6" data-testid="playoff-bracket">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!hasPlayoffGames && (
        <div className="grid gap-4 md:grid-cols-2">
          <SeedingCard
            conference="AFC"
            seeding={afcSeeding}
            teamPrimaryColor="#dc3545"
            {...(userTeamId !== undefined ? { userTeamId } : {})}
          />
          <SeedingCard
            conference="NFC"
            seeding={nfcSeeding}
            teamPrimaryColor="#007bff"
            {...(userTeamId !== undefined ? { userTeamId } : {})}
          />
        </div>
      )}

      {/* Generate Playoffs Button */}
      {!hasPlayoffGames && seasonId && developmentToolsEnabled() && (
        <Card>
          <CardContent className="py-6 text-center">
            <Trophy
              className="h-12 w-12 mx-auto mb-4"
              style={{ color: teamText(teamPrimaryColor) }}
            />
            <p className="text-lg font-semibold mb-2">Ready for Playoffs?</p>
            <p className="text-muted-foreground mb-4">
              Generate the playoff bracket based on current standings. The top 7 teams from each
              conference will compete for the championship.
            </p>
            <Button
              onClick={() => {
                void handleGeneratePlayoffs();
              }}
              disabled={isGenerating}
              style={{ backgroundColor: teamPrimaryColor }}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Trophy className="h-4 w-4 mr-2" />
                  Generate Playoff Bracket
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {hasPlayoffGames && bracket && (
        <BracketGrid bracket={bracket} {...(userTeamId !== undefined ? { userTeamId } : {})} />
      )}
    </div>
  );
}

export default PlayoffBracket;
