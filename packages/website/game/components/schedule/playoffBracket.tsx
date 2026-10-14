import { API_BASE_URL } from '@endzone/shared/constants/app';
import { Loader2, Trophy, ChevronRight, Medal, Star } from 'lucide-react';
import * as React from 'react';

import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

interface Team {
  teamId: string;
  teamName: string;
  teamCity: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  wins: number | null;
  losses: number | null;
  ties?: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  seed?: number;
  type?: 'division_winner' | 'wild_card';
}

interface PlayoffGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: {
    id: string;
    name: string;
    city: string;
    abbreviation: string;
    conference: string;
    primaryColor: string;
    secondaryColor: string;
  } | null;
  awayTeam: {
    id: string;
    name: string;
    city: string;
    abbreviation: string;
    conference: string;
    primaryColor: string;
    secondaryColor: string;
  } | null;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  homeScore: number;
  awayScore: number;
  round: string;
  week: number;
}

interface PlayoffBracketProps {
  seasonId?: string;
  teamPrimaryColor?: string;
  teamSecondaryColor?: string;
  userTeamId?: string;
}

export function PlayoffBracket({
  seasonId,
  teamPrimaryColor = '#3b82f6',
  teamSecondaryColor = '#1e40af',
  userTeamId,
}: PlayoffBracketProps) {
  const teamText = useTeamTextColor();
  const [afcSeeding, setAfcSeeding] = React.useState<Team[]>([]);
  const [nfcSeeding, setNfcSeeding] = React.useState<Team[]>([]);
  const [bracket, setBracket] = React.useState<{
    wildCard: PlayoffGame[];
    divisional: PlayoffGame[];
    conference: PlayoffGame[];
    superBowl: PlayoffGame[];
  } | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchPlayoffData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch seeding
      const seedingResponse = await fetch(
        `${API_BASE_URL}/schedule/playoffs/seeding${seasonId ? `?seasonId=${seasonId}` : ''}`
      );

      if (seedingResponse.ok) {
        const seedingData = await seedingResponse.json();
        if (seedingData.success) {
          setAfcSeeding(seedingData.data.afc.seeding || []);
          setNfcSeeding(seedingData.data.nfc.seeding || []);
        }
      }

      // Fetch bracket
      const bracketResponse = await fetch(
        `${API_BASE_URL}/schedule/playoffs/bracket${seasonId ? `?seasonId=${seasonId}` : ''}`
      );

      if (bracketResponse.ok) {
        const bracketData = await bracketResponse.json();
        if (bracketData.success) {
          setBracket(bracketData.data.bracket);
        }
      }
    } catch (err) {
      setError('Failed to load playoff data');
      console.error('Error fetching playoff data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [seasonId]);

  React.useEffect(() => {
    fetchPlayoffData().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load bracket')
    );
  }, [fetchPlayoffData]);

  const handleGeneratePlayoffs = async () => {
    if (!seasonId) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/schedule/playoffs/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seasonId }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate playoffs');
      }

      await fetchPlayoffData();
    } catch (err) {
      setError('Failed to generate playoff bracket');
      console.error('Error generating playoffs:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <Card data-testid="playoff-bracket">
        <CardContent className="py-10">
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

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

      {/* Playoff Seeding */}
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

      {/* Generate Playoffs Button */}
      {!hasPlayoffGames && seasonId && (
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

      {/* Playoff Bracket */}
      {hasPlayoffGames && bracket && (
        <div className="space-y-6">
          {/* Wild Card Round */}
          {bracket.wildCard.length > 0 && (
            <PlayoffRound
              title="Wild Card Round"
              games={bracket.wildCard}
              teamPrimaryColor={teamPrimaryColor}
              {...(userTeamId !== undefined ? { userTeamId } : {})}
            />
          )}

          {/* Divisional Round */}
          {bracket.divisional.length > 0 && (
            <PlayoffRound
              title="Divisional Round"
              games={bracket.divisional}
              teamPrimaryColor={teamPrimaryColor}
              {...(userTeamId !== undefined ? { userTeamId } : {})}
            />
          )}

          {/* Conference Championships */}
          {bracket.conference.length > 0 && (
            <PlayoffRound
              title="Conference Championships"
              games={bracket.conference}
              teamPrimaryColor={teamPrimaryColor}
              {...(userTeamId !== undefined ? { userTeamId } : {})}
            />
          )}

          {/* Super Bowl */}
          {bracket.superBowl.length > 0 && (
            <div className="relative">
              <div
                className="absolute inset-0 rounded-lg"
                style={{
                  background: `linear-gradient(135deg, ${teamPrimaryColor}10 0%, ${teamSecondaryColor}10 100%)`,
                }}
              />
              <PlayoffRound
                title="Super Bowl"
                games={bracket.superBowl}
                teamPrimaryColor={teamPrimaryColor}
                {...(userTeamId !== undefined ? { userTeamId } : {})}
                isSuperBowl
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SeedingCardProps {
  conference: 'AFC' | 'NFC';
  seeding: Team[];
  teamPrimaryColor: string;
  userTeamId?: string;
}

function SeedingCard({ conference, seeding, teamPrimaryColor, userTeamId }: SeedingCardProps) {
  const teamText = useTeamTextColor();
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <span
            className="px-2 py-0.5 rounded text-xs font-bold text-white"
            style={{ backgroundColor: teamPrimaryColor }}
          >
            {conference}
          </span>
          Playoff Seeding
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {seeding.map((team, index) => {
            const seed = team.seed ?? index + 1;
            const isUserTeam = team.teamId === userTeamId;
            const record = `${team.wins ?? 0}-${team.losses ?? 0}${team.ties ? `-${team.ties}` : ''}`;

            return (
              <div
                key={team.teamId}
                className="flex items-center gap-3 p-2 rounded-lg"
                style={{
                  backgroundColor: isUserTeam ? `${team.primaryColor}15` : undefined,
                  boxShadow: isUserTeam ? `0 0 0 2px ${team.primaryColor}` : undefined,
                }}
              >
                {/* Seed Number */}
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
                  style={{
                    backgroundColor: seed === 1 ? '#ffc107' : `${teamPrimaryColor}20`,
                    color: seed === 1 ? '#000' : teamText(teamPrimaryColor, undefined, 0.125),
                  }}
                >
                  {seed}
                </div>

                {/* Team Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-semibold text-sm truncate"
                      style={{ color: teamText(team.primaryColor, undefined, 0.08) }}
                    >
                      {team.abbreviation}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {team.teamCity} {team.teamName}
                    </span>
                    {team.type === 'division_winner' && seed <= 4 && (
                      <span title="Division Winner">
                        <Medal className="h-3 w-3 text-yellow-500 shrink-0" />
                      </span>
                    )}
                    {seed === 1 && (
                      <span title="#1 Seed - Bye Week">
                        <Star className="h-3 w-3 text-yellow-500 shrink-0" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Record */}
                <span className="text-xs text-muted-foreground">{record}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

interface PlayoffRoundProps {
  title: string;
  games: PlayoffGame[];
  teamPrimaryColor: string;
  userTeamId?: string;
  isSuperBowl?: boolean;
}

function PlayoffRound({
  title,
  games,
  teamPrimaryColor,
  userTeamId,
  isSuperBowl,
}: PlayoffRoundProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          {isSuperBowl && <Trophy className="h-5 w-5 text-yellow-500" />}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`grid gap-4 ${isSuperBowl ? 'md:grid-cols-1 max-w-lg mx-auto' : 'md:grid-cols-2 lg:grid-cols-3'}`}
        >
          {games.map((game) => (
            <PlayoffGameCard
              key={game.id}
              game={game}
              teamPrimaryColor={teamPrimaryColor}
              {...(userTeamId !== undefined ? { userTeamId } : {})}
              {...(isSuperBowl !== undefined ? { isSuperBowl } : {})}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface PlayoffGameCardProps {
  game: PlayoffGame;
  teamPrimaryColor: string;
  userTeamId?: string;
  isSuperBowl?: boolean;
}

function PlayoffGameCard({
  game,
  teamPrimaryColor,
  userTeamId,
  isSuperBowl,
}: PlayoffGameCardProps) {
  const teamText = useTeamTextColor();
  // The Super Bowl card is from-yellow-50 to-amber-50 in both themes
  const gameSurface = isSuperBowl ? '#fffbeb' : undefined;
  const { homeTeam, awayTeam, status, homeScore, awayScore } = game;

  if (!homeTeam || !awayTeam) {
    return (
      <div className="p-4 rounded-lg border border-dashed text-center text-muted-foreground">
        TBD
      </div>
    );
  }

  const isCompleted = status === 'completed';
  const homeWon = isCompleted && homeScore > awayScore;
  const awayWon = isCompleted && awayScore > homeScore;
  const isUserGame = userTeamId && (homeTeam.id === userTeamId || awayTeam.id === userTeamId);

  return (
    <div
      className={`p-4 rounded-lg border ${isSuperBowl ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200' : ''}`}
      style={{ boxShadow: isUserGame ? `0 0 0 2px ${teamPrimaryColor}` : undefined }}
    >
      <div className="space-y-3">
        {/* Away Team */}
        <div className={`flex items-center justify-between ${homeWon ? 'opacity-50' : ''}`}>
          <div className="flex items-center gap-2">
            <div
              className="h-8 w-8 rounded flex items-center justify-center text-xs font-bold"
              style={{
                backgroundColor: `${awayTeam.primaryColor}20`,
                color: teamText(awayTeam.primaryColor, gameSurface, 0.125),
              }}
            >
              {awayTeam.abbreviation}
            </div>
            <span className={`text-sm font-medium ${awayWon ? 'font-bold' : ''}`}>
              {awayTeam.city}
            </span>
            {awayWon && <Trophy className="h-4 w-4 text-yellow-500" />}
          </div>
          <span
            className={`text-lg font-bold ${awayWon ? 'text-green-500' : homeWon ? 'text-red-500' : ''}`}
          >
            {isCompleted ? awayScore : '-'}
          </span>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-px bg-border" />
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Home Team */}
        <div className={`flex items-center justify-between ${awayWon ? 'opacity-50' : ''}`}>
          <div className="flex items-center gap-2">
            <div
              className="h-8 w-8 rounded flex items-center justify-center text-xs font-bold"
              style={{
                backgroundColor: `${homeTeam.primaryColor}20`,
                color: teamText(homeTeam.primaryColor, gameSurface, 0.125),
              }}
            >
              {homeTeam.abbreviation}
            </div>
            <span className={`text-sm font-medium ${homeWon ? 'font-bold' : ''}`}>
              {homeTeam.city}
            </span>
            {homeWon && <Trophy className="h-4 w-4 text-yellow-500" />}
          </div>
          <span
            className={`text-lg font-bold ${homeWon ? 'text-green-500' : awayWon ? 'text-red-500' : ''}`}
          >
            {isCompleted ? homeScore : '-'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default PlayoffBracket;
