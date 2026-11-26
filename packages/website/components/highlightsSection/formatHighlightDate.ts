const FORMAT = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

// The plain pt-BR output is "25 de nov. de 2026"; the design reads "25 nov 2026".
export function formatHighlightDate(iso: string): string {
  const part = (type: string) =>
    FORMAT.formatToParts(new Date(iso)).find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month').replace(/\.$/, '')} ${part('year')}`;
}
