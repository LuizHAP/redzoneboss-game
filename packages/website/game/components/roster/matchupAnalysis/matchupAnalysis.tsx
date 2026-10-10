import { TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';

import { Badge } from '@game/components/ui/badge/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';
import type { MatchupAnalysis as MatchupAnalysisType } from '@game/services/ovrService';

interface MatchupAnalysisProps {
  analysis: MatchupAnalysisType;
}

export function MatchupAnalysis({ analysis }: MatchupAnalysisProps) {
  const { matchup, keyFactors, recommendation } = analysis;

  const getAdvantageIcon = () => {
    switch (matchup.advantage) {
      case 'offense':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'defense':
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getAdvantageBadge = () => {
    const colors = {
      offense: 'bg-green-500/10 text-green-500 border-green-500/20',
      defense: 'bg-red-500/10 text-red-500 border-red-500/20',
      even: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
    };

    return (
      <Badge variant="outline" className={colors[matchup.advantage]}>
        {matchup.advantage === 'offense' && 'Offensive Advantage'}
        {matchup.advantage === 'defense' && 'Defensive Advantage'}
        {matchup.advantage === 'even' && 'Even Matchup'}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getAdvantageIcon()}
          Player Matchup Analysis
        </CardTitle>
        <CardDescription>{getAdvantageBadge()}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Players */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1 p-3 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground">Offensive Player</div>
            <div className="font-semibold">{matchup.offensivePlayer.name}</div>
            <div className="text-sm text-muted-foreground">{matchup.offensivePlayer.position}</div>
            <div
              className={cn(
                'text-2xl font-bold',
                matchup.advantage === 'offense' ? 'text-green-500' : 'text-muted-foreground'
              )}
            >
              {matchup.offensivePlayer.overallRating} OVR
            </div>
          </div>

          <div className="space-y-1 p-3 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground">Defensive Player</div>
            <div className="font-semibold">{matchup.defensivePlayer.name}</div>
            <div className="text-sm text-muted-foreground">{matchup.defensivePlayer.position}</div>
            <div
              className={cn(
                'text-2xl font-bold',
                matchup.advantage === 'defense' ? 'text-red-500' : 'text-muted-foreground'
              )}
            >
              {matchup.defensivePlayer.overallRating} OVR
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground">OVR Difference</div>
            <div
              className={cn(
                'text-lg font-bold',
                matchup.ovrDifference > 0
                  ? 'text-green-500'
                  : matchup.ovrDifference < 0
                    ? 'text-red-500'
                    : 'text-yellow-500'
              )}
            >
              {matchup.ovrDifference > 0 ? '+' : ''}
              {matchup.ovrDifference}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground">Advantage %</div>
            <div className="text-lg font-bold">{matchup.advantagePercentage.toFixed(1)}%</div>
          </div>

          <div className="p-2 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground">Win Probability</div>
            <div className="text-lg font-bold">
              {(matchup.predictedWinProbability * 100).toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Key Factors */}
        {keyFactors.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Key Factors:</div>
            <div className="space-y-1">
              {keyFactors.map((factor, index) => (
                <div key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{factor}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendation */}
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="text-sm font-medium mb-1">Tactical Recommendation:</div>
          <div className="text-sm text-muted-foreground">{recommendation}</div>
        </div>
      </CardContent>
    </Card>
  );
}
