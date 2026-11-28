import type { AgendaTone } from '@game/server/data/hub/agenda/types';

export const TONE_DOT: Record<AgendaTone, string> = {
  urgent: 'bg-red-600',
  normal: 'bg-[#b45309] dark:bg-[#fbbf24]',
};

export const ROW_CLASS =
  'flex min-h-[52px] items-center gap-3 border-t px-4 py-1 text-sm first:border-t-0';

export const ROW_TEXT_CLASS = 'min-w-0 flex-1 sm:truncate';

export const ROW_TITLE_CLASS = 'block truncate font-semibold sm:inline';

export const ROW_REASON_CLASS =
  'block truncate text-[13px] text-muted-foreground sm:inline sm:text-sm';

export const ROW_ACTION_CLASS =
  'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-[13px] font-semibold text-primary hover:underline';
