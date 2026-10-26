import type { BracketColumn, BracketSlot } from './types';

import type { ScheduleGame } from '@game/server/data/schedule/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

type Conference = 'AFC' | 'NFC';

const OPEN: BracketSlot = { kind: 'open', label: ['TBD', 'TBD'] };

function subtitle(games: ScheduleGame[]): string {
  if (games.length === 0) return 'To be set';
  return games.every((game) => game.status === 'completed') ? 'Final' : 'Scheduled';
}

function slots(games: ScheduleGame[], conference: Conference, open: number): BracketSlot[] {
  const own = games.filter((game) => game.homeTeam.conference === conference);
  if (own.length === 0) return Array.from({ length: open }, () => OPEN);
  return own.map((game) => ({ kind: 'game', game }));
}

function conferenceColumns(bracket: PlayoffBracketRead, conference: Conference): BracketColumn[] {
  const bye = bracket.byes.find((team) => team.conference === conference);
  const own = (games: ScheduleGame[]) => games.filter((g) => g.homeTeam.conference === conference);
  return [
    {
      key: `${conference}-wild-card`,
      title: `${conference} Wild Card`,
      subtitle: subtitle(own(bracket.wildCard)),
      slots: [
        ...(bye ? [{ kind: 'bye' as const, team: bye }] : []),
        ...slots(bracket.wildCard, conference, 3),
      ],
    },
    {
      key: `${conference}-divisional`,
      title: `${conference} Divisional`,
      subtitle: subtitle(own(bracket.divisional)),
      slots: slots(bracket.divisional, conference, 2),
    },
    {
      key: `${conference}-championship`,
      title: `${conference} Championship`,
      subtitle: subtitle(own(bracket.conference)),
      slots: slots(bracket.conference, conference, 1),
    },
  ];
}

// AFC rounds toward the middle, the Super Bowl, then the NFC rounds back out.
export function bracketColumns(bracket: PlayoffBracketRead): BracketColumn[] {
  const superBowl: BracketColumn = {
    key: 'super-bowl',
    title: 'Super Bowl',
    subtitle: subtitle(bracket.superBowl),
    isSuperBowl: true,
    slots:
      bracket.superBowl.length > 0
        ? bracket.superBowl.map((game) => ({ kind: 'game', game }))
        : [{ kind: 'open', label: ['AFC champion', 'NFC champion'] }],
  };
  return [
    ...conferenceColumns(bracket, 'AFC'),
    superBowl,
    ...conferenceColumns(bracket, 'NFC').reverse(),
  ];
}
