import type { z } from 'zod';

import type { demoSituationSchema } from './demoSituationSchema';
import type {
  FollowUpPlayView,
  LiveGameStateView,
  LiveKickoff,
  LivePlayView,
} from '../backgroundGameSimulation/types';

export type DemoSituation = z.infer<typeof demoSituationSchema>;

export interface DemoSide {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
}

export interface DemoKickoffInput {
  gameId: string;
  situation: DemoSituation;
  receivingTeam: 'home' | 'away';
  snap?: number | undefined;
}

export interface DemoSnapInput {
  gameId: string;
  situation: DemoSituation;
  playType: 'auto' | 'punt' | 'field_goal';
  tacticalDecision?: 'punt' | 'field_goal' | 'go_for_it' | undefined;
  snap?: number | undefined;
}

export interface DemoFinishInput {
  gameId: string;
  situation: DemoSituation;
  snap?: number | undefined;
  maxPlays?: number | undefined;
}

export interface DemoKickedOff {
  kickoff: LiveKickoff;
  gameState: LiveGameStateView;
  nextSnap: number;
  week: [];
  replayed: false;
  situation: DemoSituation;
}

export interface DemoPlayed {
  play: LivePlayView;
  followUps: FollowUpPlayView[];
  gameState: LiveGameStateView;
  week: [];
  nextDown: {
    down: number;
    distance: number;
    yardLine: number;
    possession: 'home' | 'away';
    fieldPosition?: string;
  };
  nextSnap: number;
  replayed: false;
  firstOfGame: boolean;
  situation: DemoSituation;
}

export interface DemoFinished {
  gameState: LiveGameStateView;
  nextSnap: number;
  finishedNow: boolean;
  injuries: [];
  boxScore: null;
  situation: DemoSituation;
}
