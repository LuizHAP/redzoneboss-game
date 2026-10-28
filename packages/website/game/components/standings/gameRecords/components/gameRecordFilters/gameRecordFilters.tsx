import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { PLAYOFF_ROUNDS, roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { GameRecordFiltersProps } from './types';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@game/components/ui/select/select';

const LABEL = 'text-xs font-semibold text-muted-foreground';

function weekOptions(totalWeeks: number | null): { week: number; label: string }[] {
  const regular = totalWeeks ?? 18;
  const count = totalWeeks === null ? regular : regular + PLAYOFF_ROUNDS.length;
  return Array.from({ length: count }, (_, index) => {
    const week = index + 1;
    const round = totalWeeks === null ? null : roundOfWeek(totalWeeks, week);
    return { week, label: round === null ? `Week ${week}` : ROUND_NAMES[round] };
  });
}

export function GameRecordFilters({
  statusFilter,
  weekFilter,
  totalWeeks,
  onStatusFilter,
  onWeekFilter,
}: GameRecordFiltersProps) {
  if (!onStatusFilter && !onWeekFilter) return null;

  return (
    <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
      {onStatusFilter && (
        <div className="flex flex-col gap-1">
          <span id="game-status-label" className={LABEL}>
            Status
          </span>
          <Select value={statusFilter} onValueChange={onStatusFilter}>
            <SelectTrigger className="h-10 w-44" aria-labelledby="game-status-label">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Games</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="in_progress">Live</SelectItem>
              <SelectItem value="postponed">Postponed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {onWeekFilter && (
        <div className="flex flex-col gap-1">
          <span id="game-week-label" className={LABEL}>
            Week
          </span>
          <Select
            value={weekFilter?.toString() ?? 'all'}
            onValueChange={(v) => onWeekFilter(v === 'all' ? null : parseInt(v, 10))}
          >
            <SelectTrigger className="h-10 w-44" aria-labelledby="game-week-label">
              <SelectValue placeholder="Week" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Weeks</SelectItem>
              {weekOptions(totalWeeks).map(({ week, label }) => (
                <SelectItem key={week} value={week.toString()}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
