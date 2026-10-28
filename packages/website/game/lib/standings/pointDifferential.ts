export function differentialLabel(differential: number): string {
  return differential > 0 ? `+${differential}` : String(differential);
}

export function differentialClass(differential: number): string {
  if (differential > 0) return 'text-green-600 dark:text-green-400';
  if (differential < 0) return 'text-red-600 dark:text-red-400';
  return 'text-muted-foreground';
}
