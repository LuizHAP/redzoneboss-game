import type {
  SeasonCardFacts,
  SeasonCardFormat,
  SeasonCardLine,
  SeasonCardText,
} from '@endzone/shared/types/seasonCard';
import { seasonCardText } from '@endzone/shared/utils/seasonCardText';
import type { ReactElement, ReactNode } from 'react';
import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';

import { seasonCardImage } from './seasonCardImage';

type Style = Record<string, unknown>;
interface Host {
  type: string;
  style: Style;
  children: ReactNode[];
}

const champion: SeasonCardFacts = {
  username: 'mestre_do_blitz',
  year: 2027,
  wins: 12,
  losses: 4,
  ties: 1,
  pointsFor: 410,
  pointsAgainst: 320,
  finish: 'champion',
  city: 'Orange County',
  rankingPosition: 12,
};
const missed: SeasonCardFacts = {
  ...champion,
  wins: 6,
  losses: 11,
  ties: 0,
  pointsFor: 298,
  pointsAgainst: 401,
  finish: 'missed',
  city: 'Green Bay',
  rankingPosition: null,
};

function hosts(node: ReactNode): Host[] {
  if (!isValidElement(node)) {
    return [];
  }
  const element = node as ReactElement<{ style?: Style; children?: ReactNode }>;
  expect(typeof element.type, 'only host elements').toBe('string');
  const children = ([] as ReactNode[])
    .concat(element.props.children ?? [])
    .filter((child) => child !== null && child !== undefined && child !== false);
  const self: Host = { type: element.type as string, style: element.props.style ?? {}, children };
  return [self, ...children.flatMap(hosts)];
}

function lines(text: SeasonCardText): SeasonCardLine[] {
  return [
    ...text.wordmark,
    text.season,
    text.city,
    text.coach,
    text.result,
    text.recordLabel,
    text.record,
    text.pointsLabel,
    text.pointsFor,
    text.pointsForLabel,
    text.pointsAgainst,
    text.pointsAgainstLabel,
    ...(text.ranking ? [text.ranking] : []),
    text.footer,
    text.site,
  ];
}

const cases: [string, SeasonCardFacts, SeasonCardFormat, number][] = [
  ['a ranked champion, square', champion, 'square', 1080],
  ['a ranked champion, story', champion, 'story', 1920],
  ['a missed season without a position, square', missed, 'square', 1080],
  ['a missed season without a position, story', missed, 'story', 1920],
];

describe.each(cases)('the season card image for %s', (_label, facts, format, height) => {
  const text = seasonCardText(facts);
  const all = hosts(seasonCardImage(text, facts.finish, format));
  const texts = all.filter((host) => host.children.some((child) => typeof child === 'string'));

  it('is 1080 wide and as high as its format', () => {
    expect(all[0]!.style.width).toBe(1080);
    expect(all[0]!.style.height).toBe(height);
  });

  it("draws exactly the builder's strings, each alone in its element", () => {
    for (const host of texts) {
      expect(host.children).toHaveLength(1);
    }
    expect(texts.map((host) => host.children[0])).toEqual(lines(text).map((line) => line.text));
  });

  it('draws no text under 36 px', () => {
    for (const host of all.filter((each) => each.style.fontSize !== undefined)) {
      expect(host.style.fontSize).toBeGreaterThanOrEqual(36);
    }
    for (const host of texts) {
      expect(host.style.fontSize, String(host.children[0])).toBeGreaterThanOrEqual(36);
    }
  });

  it('draws in capitals exactly the lines flagged so', () => {
    const flagged = lines(text).map((line) => line.uppercase);
    expect(texts.map((host) => host.style.textTransform === 'uppercase')).toEqual(flagged);
    const others = all.filter((host) => !texts.includes(host));
    expect(others.filter((host) => host.style.textTransform !== undefined)).toEqual([]);
  });

  it("leaves room over the result's second line for an accent such as CONFERÊNCIA's", () => {
    const result = texts.find((host) => host.children[0] === text.result.text);

    expect(result?.style.lineHeight).toBeGreaterThanOrEqual(1.15);
  });

  it('uses only flexbox, the two brand fonts and no image', () => {
    for (const host of all) {
      expect(host.style.display).not.toBe('grid');
      expect(host.type).not.toBe('img');
      if (host.children.length > 1) {
        expect(host.style.display).toBe('flex');
      }
      if (host.style.fontFamily !== undefined) {
        expect(['Oswald', 'Barlow']).toContain(host.style.fontFamily);
      }
    }
  });

  it('ends with the fixed footer and the site address', () => {
    const drawn = texts.map((host) => host.children[0]);
    expect(drawn.slice(-2)).toEqual([
      'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times',
      'redzoneboss.com',
    ]);
  });
});
