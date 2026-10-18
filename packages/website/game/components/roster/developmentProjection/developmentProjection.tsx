import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

import { Badge } from '@game/components/ui/badge/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';
import type { PlayerDevelopmentRead } from '@game/server/actions/roster/types';

type DevelopmentPrediction = PlayerDevelopmentRead['predictions'][number];
type PlayerPotential = PlayerDevelopmentRead['potential'];

const STAGE_COLORS: Record<string, string> = {
  rookie: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  developing: 'bg-green-500/10 text-green-500 border-green-500/20',
  prime: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  veteran: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  declining: 'bg-red-500/10 text-red-500 border-red-500/20',
};

interface DevelopmentProjectionProps {
  predictions: DevelopmentPrediction[];
  potential?: PlayerPotential;
  currentAge: number;
}

export function DevelopmentProjection({
  predictions,
  potential,
  currentAge,
}: DevelopmentProjectionProps) {
  const getStageColor = (stage: DevelopmentPrediction['stage']) => STAGE_COLORS[stage];

  const getTrendIcon = (index: number) => {
    if (index === 0) return null;

    const current = predictions[index]?.projectedOVR;
    const previous = predictions[index - 1]?.projectedOVR;

    if (current === undefined || previous === undefined) return null;

    if (Math.round(current) > Math.round(previous)) {
      return <TrendingUp className="w-3 h-3 text-green-500" />;
    } else if (Math.round(current) < Math.round(previous)) {
      return <TrendingDown className="w-3 h-3 text-red-500" />;
    }
    return <Minus className="w-3 h-3 text-yellow-500" />;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Development Projection</CardTitle>
        <CardDescription>
          {predictions.length}-year outlook starting at age {currentAge}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Potential Summary */}
        {potential && (
          <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-muted/50">
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Current</div>
              <div className="text-xl font-bold">{potential.currentOVR}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Potential</div>
              <div className="text-xl font-bold text-primary">
                {potential.potential.potentialCeiling}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground">Growth</div>
              <div
                className={cn(
                  'text-xl font-bold',
                  potential.roomToGrow > 5
                    ? 'text-green-500'
                    : potential.roomToGrow > 0
                      ? 'text-yellow-500'
                      : 'text-red-500'
                )}
              >
                +{potential.roomToGrow}
              </div>
            </div>
          </div>
        )}

        {/* Year-by-Year Projections */}
        <div className="space-y-2">
          <div className="text-sm font-medium">Year-by-Year Projection:</div>
          <div className="space-y-2">
            {predictions.map((prediction, index) => (
              <div
                key={prediction.year}
                className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium min-w-[80px]">
                    Year {prediction.year}
                    <span className="text-muted-foreground ml-1">
                      (Age {currentAge + prediction.year})
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn('text-xs', getStageColor(prediction.stage))}
                  >
                    {prediction.stage}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  {getTrendIcon(index)}
                  <div
                    className={cn(
                      'text-lg font-bold min-w-[50px] text-right',
                      (() => {
                        const prev = index > 0 ? predictions[index - 1] : undefined;
                        const shown = Math.round(prediction.projectedOVR);
                        if (prev && shown > Math.round(prev.projectedOVR)) return 'text-green-500';
                        if (prev && shown < Math.round(prev.projectedOVR)) return 'text-red-500';
                        return '';
                      })()
                    )}
                  >
                    {Math.round(prediction.projectedOVR)}
                  </div>
                  <span className="text-xs text-muted-foreground">OVR</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Development Insights */}
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="text-sm font-medium mb-1">Development Insights:</div>
          <div className="text-sm text-muted-foreground space-y-1">
            {predictions[0]?.stage === 'rookie' && <p>• Young player with high growth potential</p>}
            {predictions.some((p) => p.stage === 'prime') && (
              <p>
                • Will reach prime years around age{' '}
                {currentAge + predictions.findIndex((p) => p.stage === 'prime')}
              </p>
            )}
            {predictions[predictions.length - 1]?.stage === 'declining' && (
              <p>• Expect decline in later years</p>
            )}
            {potential && potential.roomToGrow > 10 && <p>• Significant upside remaining</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
