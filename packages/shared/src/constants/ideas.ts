export const IDEA_TITLE_MIN = 3;
export const IDEA_TITLE_MAX = 80;
export const IDEA_DESCRIPTION_MIN = 10;
export const IDEA_DESCRIPTION_MAX = 500;
export const IDEA_DECLINE_REASON_MAX = 200;

export const IDEAS_PER_WEEK = 3;
export const IDEAS_WINDOW_DAYS = 7;
export const IDEAS_BOARD_SIZE = 100;

export const IDEA_STATUSES = ['voting', 'planned', 'in_progress', 'done'] as const;
export const IDEA_MODERATIONS = ['pending', 'approved', 'declined'] as const;
