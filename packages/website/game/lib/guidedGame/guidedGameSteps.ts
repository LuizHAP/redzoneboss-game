import type { GuidedGameStep } from './types';

export const GUIDED_GAME_ID = 'first_game';

export const GUIDED_GAME_TARGET = 'data-guided-game-target';

export const GUIDED_GAME_STEPS: readonly GuidedGameStep[] = [
  {
    id: 'snap',
    title: 'O snap',
    text: 'O snap é o começo de cada jogada. Aqui ficam PLAY e PAUSE: pause quando quiser pensar, e a partida segue de onde parou.',
  },
  {
    id: 'play_call',
    title: 'A jogada',
    text: 'A comissão técnica do seu time chama cada jogada por você. A jogada que foi a campo aparece nesta legenda, abaixo do campo.',
  },
  {
    id: 'fourth_down',
    title: 'O 4th down',
    text: 'No 4th down do seu time o jogo para e você decide: ir pra cima, punt ou field goal. O down e a distância ficam sempre no placar.',
  },
  {
    id: 'speed',
    title: 'A velocidade',
    text: 'FAST passa as jogadas mais rápido; DETAILED mostra cada jogada com calma. Toque para trocar quando quiser.',
  },
];
