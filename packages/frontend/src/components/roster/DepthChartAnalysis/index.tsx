import { Users } from 'lucide-react';

import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { cn } from '@/lib/utils';

interface DepthChartAnalysisProps {
  position: string;
  starters: Array<{
    id: string;
    name: string;
    overallRating: number;
  }>;
  backups: Array<{
    id: string;
    name: string;
    overallRating: number;
  }>;
  averageStarterOVR: number;
  averageBackupOVR: number;
  depthQuality: 'elite' | 'good' | 'average' | 'poor';
}

export function DepthChartAnalysis({
  position,
  starters,
  backups,
  averageStarterOVR,
  averageBackupOVR,
  depthQuality,
}: DepthChartAnalysisProps) {
  const getQualityColor = (quality: typeof depthQuality) => {
    const colors = {
      elite: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
      good: 'bg-green-500/10 text-green-500 border-green-500/20',
      average: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      poor: 'bg-red-500/10 text-red-500 border-red-500/20',
    };
    return colors[quality];
  };

  const getOVRColor = (ovr: number) => {
    if (ovr >= 90) return 'text-yellow-400';
    if (ovr >= 80) return 'text-green-400';
    if (ovr >= 70) return 'text-blue-400';
    if (ovr >= 60) return 'text-orange-400';
    return 'text-red-400';
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              {position} Depth Chart
            </CardTitle>
            <CardDescription>
              {starters.length} starter{starters.length !== 1 ? 's' : ''},{' '}
              {backups.length} backup{backups.length !== 1 ? 's' : ''}
            </CardDescription>
          </div>
          <Badge variant="outline" className={cn('text-xs', getQualityColor(depthQuality))}>
            {depthQuality.toUpperCase()} DEPTH
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Average OVR Comparison */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground mb-1">Starters Avg</div>
            <div className={cn('text-2xl font-bold', getOVRColor(averageStarterOVR))}>
              {averageStarterOVR.toFixed(1)}
            </div>
            <Progress
              value={(averageStarterOVR / 99) * 100}
              className="h-1 mt-2"
            />
          </div>

          <div className="p-3 rounded-lg bg-muted/50">
            <div className="text-xs text-muted-foreground mb-1">Backups Avg</div>
            <div className={cn('text-2xl font-bold', getOVRColor(averageBackupOVR))}>
              {averageBackupOVR > 0 ? averageBackupOVR.toFixed(1) : 'N/A'}
            </div>
            {averageBackupOVR > 0 && (
              <Progress
                value={(averageBackupOVR / 99) * 100}
                className="h-1 mt-2"
              />
            )}
          </div>
        </div>

        {/* Starters List */}
        <div className="space-y-2">
          <div className="text-sm font-medium">Starters:</div>
          <div className="space-y-1">
            {starters.map((starter, index) => (
              <div
                key={starter.id}
                className="flex items-center justify-between p-2 rounded-lg bg-primary/5 border border-primary/20"
              >
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-xs font-bold">
                    {index + 1}
                  </div>
                  <span className="text-sm font-medium">{starter.name}</span>
                </div>
                <span className={cn('text-sm font-bold', getOVRColor(starter.overallRating))}>
                  {starter.overallRating}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Backups List */}
        {backups.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Backups:</div>
            <div className="space-y-1">
              {backups.map((backup, index) => (
                <div
                  key={backup.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-muted/30"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-bold">
                      {index + 1}
                    </div>
                    <span className="text-sm">{backup.name}</span>
                  </div>
                  <span className={cn('text-sm font-bold', getOVRColor(backup.overallRating))}>
                    {backup.overallRating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Depth Quality Insight */}
        <div className="p-3 rounded-lg bg-muted/30 border">
          <div className="text-sm font-medium mb-1">Depth Quality Insight:</div>
          <div className="text-sm text-muted-foreground">
            {depthQuality === 'elite' &&
              'Exceptional depth at this position. Backups could start on most teams.'}
            {depthQuality === 'good' &&
              'Solid depth with capable backups. Limited drop-off from starters.'}
            {depthQuality === 'average' &&
              'Average depth. Noticeable difference between starters and backups.'}
            {depthQuality === 'poor' &&
              'Weak depth. Significant drop-off from starters. Consider upgrading backups.'}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
