import { describe, expect, it } from 'vitest';

import { prospectFileToRound } from './prospectFileToRound';
import { reviewProspectRound } from './reviewProspectRound';

const MARKDOWN = `# Prospectos
Notas soltas antes da tabela.

| # | nome/handle | canal | link | tipo | evidência | nota de fit | idioma | abordagem | rascunho |
|---|---|---|---|---|---|---|---|---|---|
| 1 | GM Games | Discord | https://discord.com/servers/gm-games | comunidade | sims de GM | 5 | EN | pedir a um mod | "Hi! We build Redzone Boss." |
| 2 | GM Games Forums | fórum | https://forums.gmgames.org | comunidade | fórum de ligas | 4 | EN | ler regras | igual ao 1 |
| 3 | Pro Football \\| NFL | podcast | https://rephonic.com/podcasts/pro-football-nfl | creator/mídia | top NFL em PT | 4 | PT | pitch | — |
| 4 | BONIZONE | podcast | [localizar] | creator | referência no BR | 4 | PT | igual ao 3 | redigir após ler regras |
| 5 | NFL Brasil | YouTube/site | [localizar] | mídia | canal oficial | 2 | PT | só após licenças | igual ao 4 |

## Pausado
Texto depois.`;

const NOBODY = { handles: new Set<string>(), refs: new Map<string, string>() };

describe('a Markdown table of prospects', () => {
  const round = prospectFileToRound(MARKDOWN);
  const items = (round?.prospects ?? []) as Record<string, unknown>[];

  it('becomes one item per row, with channel, kind and language in the pipeline words', () => {
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({
      channel: 'discord',
      name: 'GM Games',
      kind: 'community',
      language: 'en',
      score: 5,
      why: 'sims de GM',
      notes: 'pedir a um mod',
    });
    expect(items[1]).toMatchObject({ channel: 'forum' });
    expect(items[2]).toMatchObject({ name: 'Pro Football | NFL', kind: 'creator' });
    expect(items[4]).toMatchObject({ channel: 'youtube', kind: 'media' });
  });

  it('takes the draft without quotes, follows "igual ao N", and leaves out a note or a dash', () => {
    expect(items[0]!.dm).toBe('Hi! We build Redzone Boss.');
    expect(items[1]!.dm).toBe('Hi! We build Redzone Boss.');
    expect(items[2]!.dm).toBeNull();
    expect(items[3]!.dm).toBeNull();
    expect(items[4]!.dm).toBeNull();
  });

  it('leaves a "[localizar]" link empty instead of inventing one', () => {
    expect(items[3]!.url).toBeNull();
    expect(items[0]!.url).toBe('https://discord.com/servers/gm-games');
  });

  it('is reviewed like a round: new prospects with slugs, none approved', () => {
    const review = reviewProspectRound(MARKDOWN, NOBODY);

    expect(review.ok && review.entries.map((entry) => entry.kind)).toEqual(Array(5).fill('new'));
    expect(review.ok && review.entries.map((entry) => entry.handle)).toEqual([
      'discord-gm-games',
      'forum-gm-games-forums',
      'podcast-pro-football-nfl',
      'podcast-bonizone',
      'youtube-nfl-brasil',
    ]);
  });
});

describe('a CSV of prospects', () => {
  const CSV = [
    'channel,name,kind,url,language,score,why,dm',
    'reddit,"r/Football GM",community,https://www.reddit.com/r/Football_GM/,en,4,"Fãs, de GM","Oi, ""time""!"',
    'podcast,Exemplo Pod,creator,,pt,3,,',
  ].join('\n');

  it('reads quoted fields, commas inside them and empty cells', () => {
    const round = prospectFileToRound(CSV);

    expect(round?.prospects).toMatchObject([
      {
        channel: 'reddit',
        name: 'r/Football GM',
        url: 'https://www.reddit.com/r/Football_GM/',
        why: 'Fãs, de GM',
        dm: 'Oi, "time"!',
        score: 4,
      },
      { channel: 'podcast', url: null, language: 'pt', score: 3 },
    ]);
  });

  it('refuses a row with no channel or a bad score, naming the reason', () => {
    const review = reviewProspectRound(
      'channel,name,kind,url,score\nreddit,Sem nota,community,https://example.com/a,\n,Sem canal,community,https://example.com/b,3',
      NOBODY
    );

    expect(review.ok && review.entries).toMatchObject([
      { kind: 'invalid', handle: 'Sem nota' },
      { kind: 'invalid', handle: 'Sem canal' },
    ]);
  });
});

describe('text that is no table', () => {
  it.each(['', 'tabela | handle', 'só uma linha', '{ not json', 'a,b\n1,2'])(
    'is left to the JSON reader: %j',
    (text) => {
      expect(prospectFileToRound(text)).toBeNull();
    }
  );
});
