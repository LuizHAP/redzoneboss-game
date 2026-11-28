import { CITY_ONLY_TEAMS } from '@endzone/shared/constants/cityOnlyTeams';
import type { SeasonCardFinish, SeasonCardLine } from '@endzone/shared/types/seasonCard';
import { seasonCardText } from '@endzone/shared/utils/seasonCardText';
import { describe, expect, it } from 'vitest';

import { readRealMarks } from './readRealMarks';

import { teamsData } from '@/db/seeds/data/teams';

const FINISHES: SeasonCardFinish[] = [
  'champion',
  'super_bowl',
  'conference',
  'divisional',
  'wild_card',
  'missed',
];
const LEAGUE_WORDS = ['NFL', 'AFC', 'NFC', 'Super Bowl'];

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wholeWord = (word: string, flags: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}(?![\\p{L}\\p{N}])`, `u${flags}`);

// The abbreviations are matched as the card draws them, in their case: the Saints' "NO" is a mark,
// the Portuguese "no" of the ranking line is not. Nicknames and league words match in any case.
const marks = readRealMarks().teams;
const abbreviations = marks.map((team) => wholeWord(team.abbreviation, ''));
const names = [...marks.map((team) => team.name), ...LEAGUE_WORDS].map((word) =>
  wholeWord(word, 'i')
);

const drawn = (line: SeasonCardLine) => (line.uppercase ? line.text.toUpperCase() : line.text);

function forbiddenIn(text: string): string[] {
  return [...abbreviations, ...names]
    .filter((pattern) => pattern.test(text))
    .map((pattern) => pattern.source);
}

describe("the season card's text", () => {
  it('reads the 32 real nicknames and abbreviations from the real-mark source', () => {
    expect(marks).toHaveLength(32);
  });

  it('has a city-only name for exactly the seeded teams', () => {
    expect(Object.keys(CITY_ONLY_TEAMS).sort()).toEqual(teamsData.map((team) => team.id).sort());
  });

  it.each(Object.keys(CITY_ONLY_TEAMS))(
    'names no real team, abbreviation or league for %s, whatever the result',
    (teamId) => {
      for (const finish of FINISHES) {
        for (const rankingPosition of [12, null]) {
          const text = seasonCardText({
            username: 'mestre_do_blitz',
            year: 2027,
            wins: 12,
            losses: 4,
            ties: 1,
            pointsFor: 410,
            pointsAgainst: 320,
            finish,
            city: CITY_ONLY_TEAMS[teamId]!.city,
            rankingPosition,
          });
          const { footer, headline, metaTitle, metaDescription, ranking, wordmark, ...lines } =
            text;
          const shown = [
            ...wordmark.map(drawn),
            ...Object.values(lines).map(drawn),
            ...(ranking ? [drawn(ranking)] : []),
            headline,
            metaTitle,
            metaDescription,
          ];

          for (const line of shown) {
            expect(forbiddenIn(line), `${finish}, ${rankingPosition}: "${line}"`).toEqual([]);
          }
          expect(footer.text).toBe(
            'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times'
          );
        }
      }
    }
  );
});
