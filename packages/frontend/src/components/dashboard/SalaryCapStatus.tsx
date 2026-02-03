import { DollarSign, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';
import * as React from 'react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  salary: number;
}

interface SalaryCapStatusProps {
  roster: Player[];
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  // NFL salary cap for current year (2024: ~255 million)
  salaryCap?: number;
}

// Default NFL salary cap (2024 value)
const DEFAULT_SALARY_CAP = 255_000_000;

// Format salary to readable string
function formatSalary(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  } else if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return `$${amount.toLocaleString()}`;
}

export function SalaryCapStatus({
  roster,
  teamPrimaryColor,
  teamSecondaryColor: _teamSecondaryColor,
  salaryCap = DEFAULT_SALARY_CAP,
}: SalaryCapStatusProps) {
  // Prevent unused variable warning (reserved for future use)
  void _teamSecondaryColor;
  // Calculate salary statistics
  const salaryStats = React.useMemo(() => {
    if (roster.length === 0) {
      return {
        totalSalary: 0,
        capSpace: salaryCap,
        capPercentage: 0,
        topContracts: [],
        avgSalary: 0,
        isOverCap: false,
      };
    }

    const totalSalary = roster.reduce((sum, p) => sum + (p.salary || 0), 0);
    const capSpace = salaryCap - totalSalary;
    const capPercentage = Math.round((totalSalary / salaryCap) * 100);

    // Top 5 highest paid players
    const topContracts = [...roster]
      .sort((a, b) => (b.salary || 0) - (a.salary || 0))
      .slice(0, 5);

    const avgSalary = Math.round(totalSalary / roster.length);

    return {
      totalSalary,
      capSpace,
      capPercentage,
      topContracts,
      avgSalary,
      isOverCap: capSpace < 0,
    };
  }, [roster, salaryCap]);

  // Determine cap status color
  const getCapStatusColor = () => {
    if (salaryStats.capPercentage >= 95) return '#dc3545'; // Red - critical
    if (salaryStats.capPercentage >= 85) return '#ffc107'; // Yellow - warning
    return '#28a745'; // Green - healthy
  };

  return (
    <Card data-testid="salary-cap-status">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <DollarSign className="h-4 w-4" />
          Salary Cap Status
        </CardTitle>
        <CardDescription>
          Cap: {formatSalary(salaryCap)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Cap Usage Bar */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium">Cap Usage</span>
              <span
                className="text-sm font-bold"
                style={{ color: getCapStatusColor() }}
              >
                {salaryStats.capPercentage}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(salaryStats.capPercentage, 100)}%`,
                  backgroundColor: getCapStatusColor(),
                }}
              />
            </div>
            {salaryStats.isOverCap && (
              <div className="flex items-center gap-1 mt-1 text-xs text-destructive">
                <AlertTriangle className="h-3 w-3" />
                <span>Over salary cap!</span>
              </div>
            )}
          </div>

          {/* Cap Summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-background/50 p-3">
              <div className="flex items-center gap-1 text-muted-foreground mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                <span className="text-xs">Committed</span>
              </div>
              <p className="text-lg font-bold">{formatSalary(salaryStats.totalSalary)}</p>
            </div>
            <div className="rounded-lg bg-background/50 p-3">
              <div className="flex items-center gap-1 text-muted-foreground mb-1">
                <TrendingDown className="h-3.5 w-3.5" />
                <span className="text-xs">Cap Space</span>
              </div>
              <p
                className="text-lg font-bold"
                style={{ color: salaryStats.isOverCap ? '#dc3545' : '#28a745' }}
              >
                {salaryStats.isOverCap ? '-' : ''}{formatSalary(Math.abs(salaryStats.capSpace))}
              </p>
            </div>
          </div>

          {/* Average Salary */}
          <div className="rounded-lg border p-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Avg. Player Salary</span>
              <span className="font-medium">{formatSalary(salaryStats.avgSalary)}</span>
            </div>
          </div>

          {/* Top Contracts */}
          {salaryStats.topContracts.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Highest Paid Players</p>
              <div className="space-y-2">
                {salaryStats.topContracts.map((player, index) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between rounded-lg bg-background/50 p-2"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: `${teamPrimaryColor}20`,
                          color: teamPrimaryColor,
                        }}
                      >
                        {index + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {player.firstName} {player.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground">{player.position}</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium" style={{ color: teamPrimaryColor }}>
                      {formatSalary(player.salary)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default SalaryCapStatus;
