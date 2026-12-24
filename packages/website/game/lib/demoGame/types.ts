import type { SavedPlay } from '@game/lib/gamePlay/readLiveGame';
import type { ServerGameState, ServerNextDown } from '@game/lib/gamePlay/serverGameState';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import type { startDemo } from '@game/server/actions/demo/startDemo';

export interface DemoTeamsFile {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  stadium: { id: string; name: string; city: string };
}

export type DemoServed<Action extends (...args: never[]) => Promise<{ ok: boolean }>> = Extract<
  Awaited<ReturnType<Action>>,
  { ok: true }
>['data'];

export type StartedDemo = DemoServed<typeof startDemo>;
export type DemoSituation = StartedDemo['situation'];

export interface DemoTeamIds {
  homeTeamId: string;
  awayTeamId: string;
}

export interface DemoGameEntry extends DemoTeamIds {
  gameId: string;
  situation: DemoSituation;
  nextSnap: number;
  gameState: ServerGameState;
  nextDown: ServerNextDown;
  plays: SavedPlay[];
  how: 'played' | 'simulated';
  finishedSent: boolean;
}

export interface DemoAnswer {
  situation: DemoSituation;
  nextSnap: number;
  gameState: ServerGameState;
  nextDown: ServerNextDown;
  plays: SavedPlay[];
}
