import type { HubGame } from '@endzone/shared/types/hub';
import type { PlayoffRound } from '@endzone/shared/types/season';

import type { AgendaLinkItem, AgendaSource } from './types';
import { weekGamePlayable } from './weekGamePlayable';

import { liveLabel } from '@game/lib/career/liveLabel';
import { matchupSides } from '@game/lib/career/matchupSides';
import { gamePaths } from '@game/navigation/gamePaths';

const PLAYOFF_TITLES: Record<PlayoffRound, string> = {
  wild_card: 'Wild Card game',
  divisional: 'Divisional game',
  conference: 'Conference Championship',
  super_bowl: 'Super Bowl',
};

function weekTitle(game: HubGame): string {
  return game.playoffRound === null ? `Week ${game.week} game` : PLAYOFF_TITLES[game.playoffRound];
}

function reasonFor(game: HubGame, teamId: string): string {
  if (game.live !== null) return `In progress · ${liveLabel(game.live)}`;
  const opponent = matchupSides(game, teamId).opponent.team.name;
  const place = game.matchup.stadium === null ? '' : ` at ${game.matchup.stadium}`;
  return `${opponent}${place}, ${game.kickoff.time}`;
}

export function weekGameItem(source: AgendaSource): AgendaLinkItem | null {
  const game = source.weekCard?.game ?? null;
  if (game === null || !weekGamePlayable(source)) return null;
  return {
    kind: 'link',
    ...(source.firstGamePending
      ? { type: 'first_game', title: 'Play your first game' }
      : { type: 'game', title: weekTitle(game) }),
    reason: reasonFor(game, source.team.id),
    tone: 'urgent',
    cta: source.weekCard?.state === 'inProgress' ? 'Resume' : 'Play',
    to: gamePaths.game(game.id),
    feature: null,
  };
}
