import type {
  DismissalReason,
  JobGoal,
  JobGoalPosition,
  JobMeter,
  JobStatus,
} from '@endzone/shared/types/job';

export const METER_LABELS: Record<JobMeter, string> = {
  owner: 'Owner',
  fans: 'Fans',
  lockerRoom: 'Locker room',
};

export const METER_NOTES: Record<JobMeter, string> = {
  owner: 'Wins against the goal and the three-game run weigh most.',
  fans: 'Home wins and wins over stronger teams fill the stands.',
  lockerRoom: 'Close wins cost a little: the room wants margin.',
};

export const GOAL_LABELS: Record<JobGoal, string> = {
  contend: 'Contend for the title',
  playoffs: 'Make the playoffs',
  above_500: 'Finish above .500',
  rebuild: 'Rebuild',
};

export const STATUS_LABELS: Record<JobStatus, string> = {
  secure: 'Secure',
  stable: 'Stable',
  pressure: 'Under pressure',
  hot_seat: 'Hot seat',
};

export const POSITION_LABELS: Record<JobGoalPosition, string> = {
  ahead: 'Ahead',
  on_track: 'On track',
  behind: 'Behind',
};

export const DISMISSAL_REASON_LABELS: Record<DismissalReason, string> = {
  losing_streak: 'Losing the locker room and the owner',
  black_monday: 'Black Monday: the goal was missed',
};
