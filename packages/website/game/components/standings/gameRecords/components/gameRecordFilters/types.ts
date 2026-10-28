export interface GameRecordFiltersProps {
  statusFilter: string;
  weekFilter: number | null | undefined;
  totalWeeks: number | null;
  onStatusFilter?: ((status: string) => void) | undefined;
  onWeekFilter?: ((week: number | null) => void) | undefined;
}
