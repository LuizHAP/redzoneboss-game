import { Calendar, MapPin, Trophy } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

interface Team {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

interface Stadium {
  id: string;
  name: string;
  city: string;
}

interface GameCardProps {
  game: {
    id: string;
    homeTeamId: string;
    awayTeamId: string;
    homeTeam: Team | null;
    awayTeam: Team | null;
    stadium?: Stadium | null;
    scheduledDate: string;
    week: number;
    status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
    homeScore: number;
    awayScore: number;
    quarter?: number;
    timeRemaining?: string;
  };
  userTeamId?: string;
  onSimulate?: (gameId: string) => void;
  isSimulating?: boolean;
}

export function GameCard({ game, userTeamId, onSimulate, isSimulating }: GameCardProps) {
  const { homeTeam, awayTeam, status, homeScore, awayScore } = game;

  if (!homeTeam || !awayTeam) {
    return null;
  }

  const isUserGame = userTeamId && (homeTeam.id === userTeamId || awayTeam.id === userTeamId);
  const userIsHome = userTeamId === homeTeam.id;

  // Determine winner for completed games
  const isCompleted = status === 'completed';
  const homeWon = isCompleted && homeScore > awayScore;
  const awayWon = isCompleted && awayScore > homeScore;
  const isTie = isCompleted && homeScore === awayScore;

  // Format date
  const gameDate = new Date(game.scheduledDate);
  const formattedDate = gameDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = gameDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const ringStyle = isUserGame
    ? { boxShadow: `0 0 0 2px ${userIsHome ? homeTeam.primaryColor : awayTeam.primaryColor}` }
    : undefined;

  return (
    <Card
      className="overflow-hidden transition-all hover:shadow-md"
      style={ringStyle}
      data-testid="game-card"
    >
      <CardContent className="p-0">
        {/* Game Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-muted/30 border-b">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{formattedDate}</span>
            {status === 'scheduled' && <span>@ {formattedTime}</span>}
          </div>
          <StatusBadge status={status} quarter={game.quarter} timeRemaining={game.timeRemaining} />
        </div>

        {/* Teams */}
        <div className="p-4 space-y-3">
          {/* Away Team */}
          <TeamRow
            team={awayTeam}
            score={awayScore}
            isWinner={awayWon}
            isLoser={homeWon}
            isTie={isTie}
            isCompleted={isCompleted}
            isUserTeam={awayTeam.id === userTeamId}
            isAway
          />

          {/* VS Divider */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">@</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Home Team */}
          <TeamRow
            team={homeTeam}
            score={homeScore}
            isWinner={homeWon}
            isLoser={awayWon}
            isTie={isTie}
            isCompleted={isCompleted}
            isUserTeam={homeTeam.id === userTeamId}
          />
        </div>

        {/* Stadium & Actions */}
        <div className="px-4 py-2 bg-muted/20 border-t flex items-center justify-between">
          {game.stadium && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{game.stadium.name}</span>
            </div>
          )}
          {status === 'scheduled' && onSimulate && (
            <button
              onClick={() => onSimulate(game.id)}
              disabled={isSimulating}
              className="text-xs font-medium px-3 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
            >
              {isSimulating ? 'Simulating...' : 'Simulate'}
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface TeamRowProps {
  team: Team;
  score: number;
  isWinner: boolean;
  isLoser: boolean;
  isTie: boolean;
  isCompleted: boolean;
  isUserTeam?: boolean;
  isAway?: boolean;
}

function TeamRow({ team, score, isWinner, isLoser, isTie, isCompleted, isUserTeam, isAway }: TeamRowProps) {
  return (
    <div
      className={`flex items-center justify-between ${isLoser ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center gap-3">
        {/* Team Logo */}
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold shrink-0"
          style={{
            backgroundColor: `${team.primaryColor}20`,
            color: team.primaryColor,
          }}
        >
          {team.logoUrl ? (
            <img
              src={team.logoUrl}
              alt={team.name}
              className="h-8 w-8 object-contain"
            />
          ) : (
            team.abbreviation
          )}
        </div>

        {/* Team Info */}
        <div>
          <div className="flex items-center gap-2">
            <span className={`font-semibold ${isUserTeam ? 'underline' : ''}`}>
              {team.city} {team.name}
            </span>
            {isWinner && <Trophy className="h-4 w-4 text-yellow-500" />}
          </div>
          <span className="text-xs text-muted-foreground">
            {isAway ? 'Away' : 'Home'} &bull; {team.conference} {team.division}
          </span>
        </div>
      </div>

      {/* Score */}
      <div className="text-right">
        <span
          className={`text-2xl font-bold ${isWinner ? 'text-green-500' : isLoser ? 'text-red-500' : isTie ? 'text-yellow-500' : ''}`}
          style={!isCompleted ? { color: team.primaryColor } : undefined}
        >
          {isCompleted ? score : '-'}
        </span>
      </div>
    </div>
  );
}

interface StatusBadgeProps {
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  quarter?: number;
  timeRemaining?: string;
}

function StatusBadge({ status, quarter, timeRemaining }: StatusBadgeProps) {
  const getStatusStyles = () => {
    switch (status) {
      case 'scheduled':
        return { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Scheduled' };
      case 'in_progress':
        return { bg: 'bg-green-100', text: 'text-green-700', label: `Q${quarter} - ${timeRemaining}` };
      case 'completed':
        return { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Final' };
      case 'postponed':
        return { bg: 'bg-orange-100', text: 'text-orange-700', label: 'Postponed' };
      default:
        return { bg: 'bg-gray-100', text: 'text-gray-700', label: status };
    }
  };

  const styles = getStatusStyles();

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles.bg} ${styles.text}`}>
      {styles.label}
    </span>
  );
}

export default GameCard;
