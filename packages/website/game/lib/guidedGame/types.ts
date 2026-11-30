export type GuidedGameStepId = 'snap' | 'play_call' | 'fourth_down' | 'speed';

export interface GuidedGameStep {
  id: GuidedGameStepId;
  title: string;
  text: string;
}
