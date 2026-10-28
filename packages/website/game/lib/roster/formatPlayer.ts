export function formatHeight(inches: number): string {
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

export function formatSalary(salary: number): string {
  if (salary >= 1000000) return `$${(salary / 1000000).toFixed(1)}M`;
  if (salary >= 1000) return `$${(salary / 1000).toFixed(0)}K`;
  return `$${salary}`;
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  inactive: 'Inactive',
  injured_reserve: 'Injured Reserve',
  practice_squad: 'Practice Squad',
  free_agent: 'Free Agent',
  suspended: 'Suspended',
  retired: 'Retired',
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
