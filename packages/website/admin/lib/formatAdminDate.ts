// A fixed zone keeps the server's and the browser's text the same, so the page hydrates cleanly.
const DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** "24 de out., 09:12" style, in Brasília time; a dash when there is no date. */
export function formatAdminDate(iso: string | null): string {
  return iso === null ? '—' : DATE_TIME.format(new Date(iso));
}
