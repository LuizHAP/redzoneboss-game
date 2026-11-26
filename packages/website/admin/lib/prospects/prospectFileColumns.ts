/** A header written any way ("Nota de fit", "evidência") as a bare key. */
export function columnKey(header: string): string {
  if (header.trim() === '#') return '#';
  return header
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const COLUMNS: Record<string, string> = {
  '#': 'number',
  nome: 'name',
  'nome handle': 'name',
  name: 'name',
  canal: 'channel',
  channel: 'channel',
  link: 'url',
  url: 'url',
  tipo: 'kind',
  kind: 'kind',
  evidencia: 'why',
  why: 'why',
  'nota de fit': 'score',
  nota: 'score',
  score: 'score',
  idioma: 'language',
  language: 'language',
  abordagem: 'notes',
  notes: 'notes',
  rascunho: 'dm',
  dm: 'dm',
  fonte: 'sourceUrl',
  'source url': 'sourceUrl',
};

const FIRST_WORD = (value: string) => columnKey(value.split('/')[0] ?? '');

const CHANNELS: Record<string, string> = { forum: 'forum', 'steam group': 'steam' };
const KINDS: Record<string, string> = {
  comunidade: 'community',
  midia: 'media',
  jogador: 'player',
  'fan page': 'fan_page',
};

export const channelOf = (value: string) => CHANNELS[FIRST_WORD(value)] ?? FIRST_WORD(value);
export const kindOf = (value: string) => KINDS[FIRST_WORD(value)] ?? FIRST_WORD(value);
export const languageOf = (value: string) => FIRST_WORD(value);
