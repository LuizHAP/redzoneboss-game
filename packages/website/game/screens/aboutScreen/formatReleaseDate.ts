const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatReleaseDate(deployedAt: string): string {
  return DATE_FORMAT.format(new Date(deployedAt));
}
