import type { AdminTool } from './types';

const DELETED = [
  'Your team and its roster moves',
  'Seasons, games and stats',
  'Trades, contracts and the draft',
  'Your job, press conferences and news',
  'Your ranking entries',
];
const KEPT = ['Your account, username and admin access', 'The shared league and other players'];

export const adminTools: AdminTool[] = [
  {
    id: 'restart',
    label: 'Restart from zero',
    hint: 'Deletes your whole career for good and sends you to team selection. Cannot be undone.',
    variant: 'primary',
    dialog: {
      title: 'Restart your career from zero?',
      description: 'This cannot be undone. You will start over as a brand-new account.',
      confirmLabel: 'Delete my career',
      deleted: DELETED,
      kept: KEPT,
    },
  },
  {
    id: 'changeTeam',
    label: 'Change Team',
    hint: 'Deletes your whole career and takes you to choose another team. Cannot be undone.',
    variant: 'outline',
    dialog: {
      title: 'Change team?',
      description:
        'This cannot be undone. Your career is deleted and you choose a new team, as a brand-new account.',
      confirmLabel: 'Delete and change team',
      deleted: DELETED,
      kept: KEPT,
    },
  },
  {
    id: 'resetSeason',
    label: 'Reset Season',
    hint: 'Deletes your whole career and starts a fresh one with the same team, at the start of the season. Cannot be undone.',
    variant: 'destructiveOutline',
    dialog: {
      title: 'Start again with the same team?',
      description:
        'This cannot be undone. Your career is deleted and a new one starts with your current team.',
      confirmLabel: 'Delete and start again',
      deleted: DELETED,
      kept: KEPT,
    },
  },
];
