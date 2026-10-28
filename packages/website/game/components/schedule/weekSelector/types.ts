export interface WeekSelectorProps {
  currentWeek: number;
  // The last week the selector reaches, and the regular season's last week.
  totalWeeks: number;
  regularWeeks: number;
  selectedWeek: number;
  onWeekChange: (week: number) => void;
}
