/**
 * Game Final Modal
 *
 * Post-game summary: final score, team stat comparison, and the button that
 * kicks off the advance-to-next-week flow.
 */

import type { SimulationGameState, TeamSimulationStats } from '@endzone/shared/types/simulation';
import { BarChart3 } from 'lucide-react';
import type { ReactNode } from 'react';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { Button } from '@game/components/ui/button/button';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

export interface GameFinalModalProps {
  gameState: SimulationGameState;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  isAdvancing: boolean;
  advanceMessage: string;
  onContinue: () => void;
  continueLabel?: string | undefined;
  /** Shown where the continue button is, and the button is left out */
  actions?: ReactNode;
}

export function GameFinalModal({
  gameState,
  homeTeam,
  awayTeam,
  homeTeamStats,
  awayTeamStats,
  isAdvancing,
  advanceMessage,
  onContinue,
  continueLabel = 'Continue to Next Week',
  actions,
}: GameFinalModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Game Final</h3>
          </div>

          {/* Final Score */}
          <div className="text-center mb-6">
            <div className="text-3xl font-bold mb-2">
              {gameState.score.away} - {gameState.score.home}
            </div>
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <TeamLabel team={awayTeam} />
              <span>vs</span>
              <TeamLabel team={homeTeam} />
            </div>
          </div>

          {/* Game Statistics */}
          {(homeTeamStats || awayTeamStats) && (
            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <TeamStatCard team={homeTeam} stats={homeTeamStats} />
                <TeamStatCard team={awayTeam} stats={awayTeamStats} />
              </div>

              {/* Turnovers */}
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-2 rounded bg-red-500/10">
                  <div className="text-sm font-medium">Turnovers</div>
                  <div className="text-lg font-bold text-red-500">
                    {homeTeamStats?.turnovers ?? 0} - {awayTeamStats?.turnovers ?? 0}
                  </div>
                </div>
                <div className="text-center p-2 rounded bg-green-500/10">
                  <div className="text-sm font-medium">First Downs</div>
                  <div className="text-lg font-bold text-green-500">
                    {homeTeamStats?.firstDowns ?? 0} - {awayTeamStats?.firstDowns ?? 0}
                  </div>
                </div>
              </div>

              {/* Punts and Field Goals */}
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-2 rounded bg-blue-500/10">
                  <div className="text-sm font-medium">Punts</div>
                  <div className="text-lg font-bold text-blue-500">
                    {homeTeamStats?.punts ?? 0} - {awayTeamStats?.punts ?? 0}
                  </div>
                </div>
                <div className="text-center p-2 rounded bg-orange-500/10">
                  <div className="text-sm font-medium">Field Goals</div>
                  <div className="text-lg font-bold text-orange-500">
                    {homeTeamStats?.fieldGoalsMade ?? 0}/{homeTeamStats?.fieldGoalAttempts ?? 0} -{' '}
                    {awayTeamStats?.fieldGoalsMade ?? 0}/{awayTeamStats?.fieldGoalAttempts ?? 0}
                  </div>
                </div>
              </div>
            </div>
          )}

          {actions ?? (
            <Button onClick={onContinue} className="w-full" size="lg" disabled={isAdvancing}>
              {isAdvancing ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  {advanceMessage}
                </span>
              ) : (
                continueLabel
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function TeamStatCard({ team, stats }: { team: TeamInfo; stats: TeamSimulationStats | null }) {
  const teamText = useTeamTextColor();
  return (
    <div className="text-center p-3 rounded-lg bg-background/50">
      <TeamLabel
        team={team}
        className="mb-1 justify-center"
        textClassName="text-sm font-medium text-muted-foreground"
      />
      <div className="text-xs text-muted-foreground mb-1">
        Possessions: {stats?.possessions ?? 0}
      </div>
      <div className="text-lg font-bold" style={{ color: teamText(team.primaryColor) }}>
        {stats?.totalYards ?? 0} YDS
      </div>
      <div className="text-xs text-muted-foreground">
        {stats?.passingYards ?? 0} PASS / {stats?.rushingYards ?? 0} RUSH
      </div>
    </div>
  );
}
