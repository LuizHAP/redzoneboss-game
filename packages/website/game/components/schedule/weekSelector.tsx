import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

import { Button } from '@game/components/ui/button/button';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

interface WeekSelectorProps {
  currentWeek: number;
  totalWeeks: number;
  selectedWeek: number;
  onWeekChange: (week: number) => void;
  teamPrimaryColor?: string;
}

export function WeekSelector({
  currentWeek,
  totalWeeks,
  selectedWeek,
  onWeekChange,
  teamPrimaryColor = '#3b82f6',
}: WeekSelectorProps) {
  const teamText = useTeamTextColor();
  const getWeekLabel = (week: number) => {
    if (week === 18) return 'Wild Card';
    if (week === 19) return 'Divisional';
    if (week === 20) return 'Conference';
    if (week === 21) return 'Super Bowl';
    return `Week ${week}`;
  };

  const handlePrevious = () => {
    if (selectedWeek > 1) {
      onWeekChange(selectedWeek - 1);
    }
  };

  const handleNext = () => {
    if (selectedWeek < totalWeeks) {
      onWeekChange(selectedWeek + 1);
    }
  };

  const handleCurrentWeek = () => {
    onWeekChange(currentWeek);
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4" data-testid="week-selector">
      {/* Week Navigation */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrevious}
          disabled={selectedWeek <= 1}
          className="h-9 w-9 p-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div
          className="flex items-center gap-2 px-4 py-2 rounded-lg min-w-[140px] justify-center"
          style={{
            backgroundColor: `${teamPrimaryColor}15`,
            borderColor: teamPrimaryColor,
          }}
        >
          <Calendar
            className="h-4 w-4"
            style={{ color: teamText(teamPrimaryColor, undefined, 0.08) }}
          />
          <span
            className="font-semibold"
            style={{ color: teamText(teamPrimaryColor, undefined, 0.08) }}
          >
            {getWeekLabel(selectedWeek)}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleNext}
          disabled={selectedWeek >= totalWeeks}
          className="h-9 w-9 p-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-2">
        {selectedWeek !== currentWeek && currentWeek > 0 && (
          <Button variant="ghost" size="sm" onClick={handleCurrentWeek} className="text-xs">
            Go to Current Week
          </Button>
        )}
        {selectedWeek === currentWeek && (
          <span className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
            Current Week
          </span>
        )}
      </div>

      {/* Week Quick Select */}
      <div className="hidden lg:flex items-center gap-1 flex-wrap">
        {/* Regular season weeks */}
        <div className="flex gap-1">
          {[1, 5, 9, 13, 17].map((week) => (
            <Button
              key={week}
              variant={selectedWeek === week ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onWeekChange(week)}
              className="h-7 w-7 p-0 text-xs"
              style={selectedWeek === week ? { backgroundColor: teamPrimaryColor } : undefined}
            >
              {week}
            </Button>
          ))}
        </div>

        {/* Playoff indicator */}
        {totalWeeks > 17 && (
          <>
            <div className="h-4 w-px bg-border mx-1" />
            <div className="flex gap-1">
              {[18, 19, 20, 21]
                .filter((w) => w <= totalWeeks)
                .map((week) => (
                  <Button
                    key={week}
                    variant={selectedWeek === week ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => onWeekChange(week)}
                    className="h-7 px-2 text-xs"
                    style={
                      selectedWeek === week ? { backgroundColor: teamPrimaryColor } : undefined
                    }
                    title={getWeekLabel(week)}
                  >
                    {week === 18 ? 'WC' : week === 19 ? 'DIV' : week === 20 ? 'CC' : 'SB'}
                  </Button>
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default WeekSelector;
