/**
 * Live Game Route
 *
 * Displays the live game broadcast UI for a specific game.
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Loader2, ArrowLeft } from 'lucide-react';
import * as React from 'react';

import { LiveGameBroadcast } from '@/components/liveGameUi/liveGameBroadcast';
import { Button } from '@/components/ui/button/button';
import { env } from '@/lib/env';
import { useFranchise } from '@/lib/franchise';
import type { TeamInfo } from '@/lib/gamePlay/types';

// Note: Route types will be properly generated when dev server runs
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Route = createFileRoute('/game/$gameId' as any)({
  component: GamePage,
});

function GamePage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params = (Route as any).useParams();
  const gameId = params?.gameId ?? 'demo';
  const navigate = useNavigate();
  const { selectedFranchise, isLoading: isFranchiseLoading } = useFranchise();
  const [homeTeam, setHomeTeam] = React.useState<TeamInfo | null>(null);
  const [awayTeam, setAwayTeam] = React.useState<TeamInfo | null>(null);
  const [stadium, setStadium] = React.useState<{ id: string; name: string; city: string } | null>(
    null
  );
  const [userTeamId, setUserTeamId] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Fetch game and team data
  React.useEffect(() => {
    const useMockData = () => {
      // Create mock teams for demonstration
      const mockHomeTeam: TeamInfo = {
        id: 'home-team',
        name: 'Eagles',
        city: 'Philadelphia',
        abbreviation: 'PHI',
        primaryColor: '#004C54',
        secondaryColor: '#A5ACAF',
      };

      const mockAwayTeam: TeamInfo = {
        id: 'away-team',
        name: 'Cowboys',
        city: 'Dallas',
        abbreviation: 'DAL',
        primaryColor: '#003594',
        secondaryColor: '#869397',
      };

      setHomeTeam(mockHomeTeam);
      setAwayTeam(mockAwayTeam);
      // In demo mode, user controls home team
      setUserTeamId('home-team');
    };

    const fetchGameData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const apiUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;

        // Try to fetch game data
        const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);

        if (gameResponse.ok) {
          const gameData = await gameResponse.json();
          if (gameData.success && gameData.data) {
            // Set stadium info
            if (gameData.data.stadium) {
              setStadium({
                id: gameData.data.stadium.id,
                name: gameData.data.stadium.name,
                city: gameData.data.stadium.city,
              });
            }

            // Fetch team data
            const [homeTeamRes, awayTeamRes] = await Promise.all([
              fetch(`${apiUrl}/franchises/${gameData.data.homeTeamId}`),
              fetch(`${apiUrl}/franchises/${gameData.data.awayTeamId}`),
            ]);

            if (homeTeamRes.ok) {
              const homeData = await homeTeamRes.json();
              if (homeData.success) {
                const homeTeamInfo: TeamInfo = {
                  id: homeData.data.id,
                  name: homeData.data.name,
                  city: homeData.data.city,
                  abbreviation: homeData.data.abbreviation,
                  primaryColor: homeData.data.primaryColor,
                  secondaryColor: homeData.data.secondaryColor,
                  logoUrl: homeData.data.logoUrl,
                };

                const homeRecordRes = await fetch(
                  `${apiUrl}/standings/team/${homeData.data.id}/record`
                );
                if (homeRecordRes.ok) {
                  const homeRecordData = await homeRecordRes.json();
                  if (homeRecordData.success && homeRecordData.data.record) {
                    homeTeamInfo.standings = homeRecordData.data.record;
                  }
                }

                setHomeTeam(homeTeamInfo);

                // Check if this is the user's team
                if (selectedFranchise && homeTeamInfo.id === selectedFranchise.id) {
                  setUserTeamId(homeTeamInfo.id);
                }
              }
            }

            if (awayTeamRes.ok) {
              const awayData = await awayTeamRes.json();
              if (awayData.success) {
                const awayTeamInfo: TeamInfo = {
                  id: awayData.data.id,
                  name: awayData.data.name,
                  city: awayData.data.city,
                  abbreviation: awayData.data.abbreviation,
                  primaryColor: awayData.data.primaryColor,
                  secondaryColor: awayData.data.secondaryColor,
                  logoUrl: awayData.data.logoUrl,
                };

                const awayRecordRes = await fetch(
                  `${apiUrl}/standings/team/${awayData.data.id}/record`
                );
                if (awayRecordRes.ok) {
                  const awayRecordData = await awayRecordRes.json();
                  if (awayRecordData.success && awayRecordData.data.record) {
                    awayTeamInfo.standings = awayRecordData.data.record;
                  }
                }

                setAwayTeam(awayTeamInfo);

                // Check if this is the user's team
                if (selectedFranchise && awayTeamInfo.id === selectedFranchise.id) {
                  setUserTeamId(awayTeamInfo.id);
                }
              }
            }
          }
        } else {
          // If game fetch fails, use mock data for demonstration
          console.log('Using mock data for game demonstration');
          useMockData();
        }
      } catch (err) {
        console.log('Error fetching game data, using mock data:', err);
        useMockData();
      } finally {
        setIsLoading(false);
      }
    };

    fetchGameData().catch((err) => console.error('Error fetching game:', err));
  }, [gameId]);

  // Loading state
  if (isLoading || isFranchiseLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-black via-zinc-900 to-black">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !homeTeam || !awayTeam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-black via-zinc-900 to-black">
        <div className="text-center max-w-md p-6">
          <div className="error mb-4">
            <h2 className="text-lg font-bold mb-2">Error Loading Game</h2>
            <p>{error || 'Failed to load team data'}</p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              void navigate({ to: '/schedule' });
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Schedule
          </Button>
        </div>
      </div>
    );
  }

  return (
    <LiveGameBroadcast
      gameId={gameId}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
      stadium={stadium}
      userTeamId={userTeamId}
      backUrl="/schedule"
    />
  );
}

export default GamePage;
