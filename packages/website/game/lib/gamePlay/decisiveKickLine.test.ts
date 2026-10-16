import type { PathSegment } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { decisiveKickLine } from './decisiveKickLine';
import type { FieldHighlight } from './types';

const kick: PathSegment = { kind: 'kick', from: 63, to: 110, team: 'offense' };

const kickBy = (offenseIsHome: boolean, good = true, endedGameAt?: string): FieldHighlight => ({
  kind: good ? 'field_goal' : 'missed_field_goal',
  label: '',
  quarter: 4,
  offenseIsHome,
  teamIsHome: offenseIsHome,
  path: { segments: [kick] },
  decisive: endedGameAt === undefined ? {} : { endedGameAt },
});

describe('decisiveKickLine', () => {
  it('calls a kick that ended the game game-winning, with the clock, the kicker first', () => {
    expect(decisiveKickLine(kickBy(false, true, '0:00'), kick, { home: 17, away: 20 })).toEqual([
      'GAME-WINNING 47-YD FG · ',
      { team: 'away' },
      ' 20–17 ',
      { team: 'home' },
      ' · 0:00',
    ]);
  });

  it('calls a lead with time left go-ahead, and a tie game-tying, with no clock', () => {
    expect(decisiveKickLine(kickBy(true), kick, { home: 20, away: 17 })[0]).toBe(
      'GO-AHEAD 47-YD FG · '
    );
    expect(decisiveKickLine(kickBy(true), kick, { home: 17, away: 17 })).toEqual([
      'GAME-TYING 47-YD FG · ',
      { team: 'home' },
      ' 17–17 ',
      { team: 'away' },
    ]);
  });

  it('puts the other team first under a miss, and leaves out a side the server did not send', () => {
    expect(
      decisiveKickLine(kickBy(true, false), { ...kick, side: 'left' }, { home: 14, away: 17 })
    ).toEqual(['47-YD ATTEMPT WIDE LEFT · ', { team: 'away' }, ' 17–14 ', { team: 'home' }]);
    expect(decisiveKickLine(kickBy(true, false), kick, { home: 14, away: 17 })[0]).toBe(
      '47-YD ATTEMPT · '
    );
  });
});
