/**
 * Tactical Prompts Component
 *
 * Displays tactical decision prompts during game simulation,
 * allowing users to make strategic choices.
 */

import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { AlertCircle, Crosshair, Clock, Flag, HelpCircle } from 'lucide-react';

import { Card, CardHeader, CardTitle, CardContent } from '@game/components/ui/card/card';
import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';
import type { TacticalPrompt, TeamInfo } from '@game/lib/gamePlay/types';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

interface TacticalPromptsProps {
  /** Current tactical prompt */
  prompt: TacticalPrompt | null;
  /** Whether waiting for decision */
  isAwaitingDecision: boolean;
  /** Callback when decision is made */
  onDecision: (optionId: string) => void;
  /** Callback when closing modal (for "Let AI decide") */
  onClose?: () => void;
  /** Callback to toggle AI decision maker */
  toggleAiDecisionMaker?: () => void;
  /** Whether AI decision maker is currently active */
  aiDecisionMaker?: boolean;
  /** Current team info (team making decision) */
  currentTeam: TeamInfo | null;
  /** Home team info (for score display) */
  homeTeam: TeamInfo | null;
  /** Away team info (for score display) */
  awayTeam: TeamInfo | null;
  /** Current game state (for down, distance, yard line) */
  gameState: SimulationGameState | null;
  /** Optional className */
  className?: string;
}

function PromptIcon({ type }: { type: TacticalPrompt['type'] }) {
  const className = 'h-5 w-5 text-primary';
  switch (type) {
    case 'play_call':
      return <Crosshair className={className} />;
    case 'timeout':
      return <Clock className={className} />;
    case 'challenge':
      return <Flag className={className} />;
    case 'two_point_decision':
    case 'fourth_down':
      return <AlertCircle className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
}

function getPromptColor(type: TacticalPrompt['type']) {
  switch (type) {
    case 'play_call':
      return 'from-blue-500/20 to-blue-600/20 border-blue-500/50';
    case 'timeout':
      return 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/50';
    case 'challenge':
      return 'from-red-500/20 to-red-600/20 border-red-500/50';
    case 'two_point_decision':
      return 'from-green-500/20 to-green-600/20 border-green-500/50';
    case 'fourth_down':
      return 'from-orange-500/20 to-orange-600/20 border-orange-500/50';
    default:
      return 'from-primary/20 to-accent/20 border-primary/50';
  }
}

export function TacticalPrompts({
  prompt,
  isAwaitingDecision,
  onDecision,
  onClose,
  toggleAiDecisionMaker,
  aiDecisionMaker,
  currentTeam,
  homeTeam,
  awayTeam,
  gameState,
  className,
}: TacticalPromptsProps) {
  const teamText = useTeamTextColor();
  if (!isAwaitingDecision || !prompt) {
    return (
      <Card className={cn('h-full', className)} data-testid="tactical-prompts">
        <CardHeader className="pb-2 border-b border-white/10">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Crosshair className="h-5 w-5 text-primary" />
            Tactical Decisions
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <div className="text-center text-muted-foreground">
            <HelpCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No decisions pending</p>
            <p className="text-xs">Tactical prompts will appear here during gameplay</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const colorClass = getPromptColor(prompt.type);
  const teamColor = currentTeam?.primaryColor ?? '#00d9ff';

  return (
    <Card
      className={cn('h-full overflow-hidden', 'ring-2 ring-primary/50 animate-pulse', className)}
      data-testid="tactical-prompts"
    >
      <CardHeader className={cn('pb-2 border-b border-white/10 bg-gradient-to-r', colorClass)}>
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <PromptIcon type={prompt.type} />
          {prompt.message}
        </CardTitle>
      </CardHeader>

      <CardContent className="p-3">
        {/* Team Indicator */}
        {currentTeam && (
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
            <div
              className="flex h-7 w-7 items-center justify-center rounded text-xs font-bold"
              style={{
                backgroundColor: `${teamColor}30`,
                color: teamText(teamColor, undefined, 0.19),
              }}
            >
              {currentTeam.abbreviation}
            </div>
            <div>
              <div className="text-sm font-medium text-foreground">
                {currentTeam.city} {currentTeam.name}
              </div>
              <div className="text-[10px] text-muted-foreground">Make your decision</div>
            </div>
          </div>
        )}

        {/* Game Context */}
        {gameState && homeTeam && awayTeam && (
          <div className="mb-3 p-2 rounded-lg bg-white/5 border border-white/10">
            {/* Score */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">{awayTeam.abbreviation}</span>
                <span className="text-base font-bold text-foreground">{gameState.score.away}</span>
              </div>
              <span className="text-xs text-muted-foreground">@</span>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold text-foreground">{gameState.score.home}</span>
                <span className="text-xs text-muted-foreground">{homeTeam.abbreviation}</span>
              </div>
            </div>

            {/* Down & Distance, Yard Line */}
            <div className="grid grid-cols-3 gap-1.5 text-center mb-2">
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Down</div>
                <div className="text-sm font-bold text-foreground">
                  {gameState.downAndDistance?.down ?? 1}
                  {['st', 'nd', 'rd', 'th'][(gameState.downAndDistance?.down ?? 1) - 1] ?? 'th'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">To Go</div>
                <div className="text-sm font-bold text-foreground">
                  {gameState.downAndDistance?.distance ?? 10} yds
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground mb-0.5">Ball On</div>
                <div className="text-sm font-bold text-foreground">
                  {fieldPositionLabel(gameState.downAndDistance?.lineOfScrimmage ?? 25)}
                </div>
              </div>
            </div>

            {/* Quarter & Time */}
            <div className="pt-2 border-t border-white/10 text-center">
              <div className="text-[10px] text-muted-foreground">
                Q{gameState.clock.quarter} • {Math.floor(gameState.clock.timeRemaining / 60)}:
                {(gameState.clock.timeRemaining % 60).toString().padStart(2, '0')}
              </div>
            </div>
          </div>
        )}

        {/* Options */}
        <div className="space-y-1.5">
          {prompt.options.map((option, index) => (
            <button
              key={option.id}
              onClick={() => onDecision(option.id)}
              className={cn(
                'w-full p-3 rounded-lg border transition-all text-left',
                'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20',
                'focus:outline-none focus:ring-2 focus:ring-primary/50',
                'group'
              )}
            >
              <div className="flex items-start gap-2">
                {/* Option Number */}
                <div
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                  style={{
                    backgroundColor: `${teamColor}30`,
                    color: teamText(teamColor, undefined, 0.19),
                  }}
                >
                  {index + 1}
                </div>

                {/* Option Content */}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                    {option.label}
                  </div>
                  {option.description != null && (
                    <div className="text-xs text-muted-foreground mt-0.5">{option.description}</div>
                  )}
                </div>

                {/* Arrow */}
                <div className="text-muted-foreground group-hover:text-primary transition-colors shrink-0 text-sm">
                  {'->'}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Auto Decision Button */}
        <div className="mt-2">
          <button
            onClick={() => {
              if (toggleAiDecisionMaker && aiDecisionMaker !== true) {
                toggleAiDecisionMaker();
              } else {
                onDecision('auto');
              }
              if (onClose) {
                onClose();
              }
            }}
            className={cn(
              'w-full p-2 rounded-lg border transition-all text-center',
              'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-500/50',
              'focus:outline-none focus:ring-2 focus:ring-blue-500/50',
              'group'
            )}
          >
            <div className="text-xs text-blue-400 group-hover:text-blue-300 transition-colors flex items-center justify-center gap-1.5">
              <span className="font-medium">Let AI decide for me</span>
              <span className="text-[10px] opacity-75">(AI: ON)</span>
            </div>
          </button>
        </div>

        {/* Quick Select Hint */}
        <div className="mt-3 pt-2 border-t border-white/10">
          <div className="text-[10px] text-muted-foreground text-center">
            Press{' '}
            <kbd className="px-1 py-0.5 bg-black/40 rounded text-primary font-mono text-[10px]">
              1
            </kbd>
            -
            <kbd className="px-1 py-0.5 bg-black/40 rounded text-primary font-mono text-[10px]">
              {prompt.options.length}
            </kbd>{' '}
            to quick select
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default TacticalPrompts;
