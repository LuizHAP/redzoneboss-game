import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import type { OVRCalculationResult } from '@/services/ovrService';

interface OVRBreakdownProps {
  breakdown: OVRCalculationResult;
}

export function OVRBreakdown({ breakdown }: OVRBreakdownProps) {
  const sortedAttributes = [...breakdown.breakdown].sort(
    (a, b) => b.contribution - a.contribution
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>OVR Breakdown</CardTitle>
        <CardDescription>
          Overall Rating: <span className="text-lg font-bold">{breakdown.overallRating}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedAttributes.map((attr) => (
            <div key={attr.attributeName} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium capitalize">
                  {attr.attributeName.replace(/([A-Z])/g, ' $1').trim()}
                </span>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span>{attr.value}</span>
                  <span className="text-xs">
                    ({(attr.weight * 100).toFixed(0)}% weight)
                  </span>
                </div>
              </div>
              <Progress
                value={(attr.contribution / breakdown.overallRating) * 100}
                className="h-2"
              />
              <div className="text-xs text-muted-foreground text-right">
                Contribution: {attr.contribution.toFixed(1)}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
