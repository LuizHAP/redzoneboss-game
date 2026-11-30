// A fixed zone keeps the server's and the browser's text the same, so the page hydrates cleanly.
const ZONE = 'America/Sao_Paulo';
const DATE = new Intl.DateTimeFormat('pt-BR', {
  timeZone: ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const DAY = new Intl.DateTimeFormat('pt-BR', { timeZone: ZONE, day: '2-digit', month: '2-digit' });

export function formatIdeaDate(iso: string): string {
  return DATE.format(new Date(iso));
}

export function formatIdeaDay(iso: string): string {
  return DAY.format(new Date(iso));
}
