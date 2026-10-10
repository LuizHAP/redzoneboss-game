// The stored date is a plain ISO date; formatted in local time it shows the day before in BRT.
export function gameDateLabel(scheduledDate: string): string {
  return new Date(scheduledDate)
    .toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
    .replace(',', '');
}
