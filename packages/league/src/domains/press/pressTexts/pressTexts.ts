import type { PressKind, PressTone } from '@endzone/shared/types/press';

// {opponent}, {score} and {streak} are filled from the game. A wording is picked by a hash of the
// question id, so the same question always reads the same.
export interface KindTexts {
  questions: [string, string];
  answers: Record<PressTone, string>;
}

export const PRESS_TEXTS: Record<PressKind, KindTexts> = {
  first_game: {
    questions: [
      'The season opens against {opponent}. What do you expect from your team?',
      'Opening day is near and {opponent} is next. How do you feel about this group?',
    ],
    answers: {
      confident:
        'We have the best roster in this division, and we will show it from the first snap.',
      humble: 'We respect {opponent}. We take it one play at a time and earn every yard.',
      demanding: 'I expect every starter to be at their best from day one. Nobody is safe.',
      evasive: 'It is just the first game. Ask me again in a few weeks.',
    },
  },
  after_win: {
    questions: [
      'You beat {opponent} {score}. What do you tell the fans?',
      'A {score} win over {opponent}. What made the difference?',
    ],
    answers: {
      confident: 'We are the better team, and this game showed it.',
      humble: '{opponent} is a tough team. We got some breaks and we have a lot to fix.',
      demanding: 'A win is not enough. Players who do not give full effort will not play.',
      evasive: 'One game at a time. We will watch the film and move on.',
    },
  },
  after_loss: {
    questions: [
      'You lost to {opponent} {score}. What went wrong?',
      'A {score} loss against {opponent}. Who is to blame?',
    ],
    answers: {
      confident: 'We are still the better team. This one is a blip, and it will not happen again.',
      humble: 'That one is on me. We did not prepare well enough, and I will fix it.',
      demanding: 'This is not good enough. Some players need to look at themselves in the mirror.',
      evasive: 'We will look at the tape and come back with an answer later.',
    },
  },
  blowout_win: {
    questions: [
      'A {score} rout of {opponent}. Did you expect this?',
      'You crushed {opponent} {score}. Is this team a contender?',
    ],
    answers: {
      confident: 'Yes. This is what we are when we play our game, and the league should take note.',
      humble: 'We played a good game, but one result does not make a season.',
      demanding: 'Good, but there were loose plays. I want the same effort every week.',
      evasive: 'I am happy for the players. Now we turn to the next one.',
    },
  },
  blowout_loss: {
    questions: [
      'A {score} defeat against {opponent}. What do you say to the fans?',
      '{opponent} beat you {score}. Is your job in danger?',
    ],
    answers: {
      confident: 'We will bounce back. I have no doubt about the quality of this team.',
      humble: 'We were not good enough today, and the fans deserve better. We will own it.',
      demanding: 'That effort was unacceptable. Changes will be made if it does not improve.',
      evasive: 'I will not comment on a game like that. Let us move forward.',
    },
  },
  win_streak: {
    questions: [
      'That is {streak} wins in a row, the last one over {opponent}. Is this team for real?',
      '{streak} straight wins after {score} against {opponent}. How far can this go?',
    ],
    answers: {
      confident: 'Yes, and we are only getting started. We are chasing the title.',
      humble: 'Streaks end. We stay hungry and keep our feet on the ground.',
      demanding: 'I do not care about the streak. I demand more from every player.',
      evasive: 'I do not like to talk about streaks. We focus on the next game.',
    },
  },
  loss_streak: {
    questions: [
      '{streak} losses in a row, the last to {opponent}. Are you the man to turn this around?',
      'The team has lost {streak} straight after {score} against {opponent}. What changes now?',
    ],
    answers: {
      confident: 'Yes. I know this team, and the turnaround starts this week.',
      humble: 'We are not good enough right now. I take the blame and I will work harder.',
      demanding: 'Nobody has a guaranteed spot. Effort and results decide who plays.',
      evasive: 'I will not speculate. We keep working.',
    },
  },
};
