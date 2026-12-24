import type { DemoServed, DemoTeamIds } from './types';

import type { SavedPlay } from '@game/lib/gamePlay/readLiveGame';
import type { demoKickoff } from '@game/server/actions/demo/demoKickoff';
import type { demoSnap } from '@game/server/actions/demo/demoSnap';

type Played = DemoServed<typeof demoSnap>;
type Kickoff = DemoServed<typeof demoKickoff>['kickoff'];

const teamOf = (side: 'home' | 'away', teams: DemoTeamIds) =>
  side === 'home' ? teams.homeTeamId : teams.awayTeamId;

export function savedPlaysOf(
  play: Played['play'],
  followUps: Played['followUps'],
  teams: DemoTeamIds
): SavedPlay[] {
  const own: SavedPlay = {
    quarter: play.quarter,
    time: play.time,
    down: play.down,
    distance: play.distance,
    yardLine: play.yardLine,
    playType: play.playType,
    result: play.result,
    yardsGained: play.yardsGained,
    description: play.description,
    teamId: teamOf(play.offense, teams),
    isScoring: play.points > 0,
  };
  const after = followUps.map(
    (followUp): SavedPlay => ({
      quarter: followUp.quarter,
      time: play.time,
      down: 0,
      distance: 0,
      yardLine: play.yardLine,
      playType: followUp.playType,
      result: followUp.result,
      yardsGained: 0,
      description: followUp.description,
      teamId: teamOf(followUp.team, teams),
      isScoring: followUp.points > 0,
    })
  );
  return [own, ...after];
}

export function savedKickoffOf(kickoff: Kickoff, teams: DemoTeamIds): SavedPlay {
  return {
    quarter: 1,
    time: '15:00',
    down: 0,
    distance: 0,
    yardLine: 35,
    playType: 'kickoff',
    result: kickoff.isReturnTouchdown
      ? 'return_touchdown'
      : kickoff.isTouchback
        ? 'touchback'
        : 'return',
    yardsGained: kickoff.kickDistance,
    description: kickoff.description,
    teamId: teamOf(kickoff.kickingTeam, teams),
    isScoring: kickoff.isReturnTouchdown,
  };
}
