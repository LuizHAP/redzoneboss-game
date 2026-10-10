import type { HubSeason } from '@endzone/shared/types/hub';

const PHASE_LABELS: Record<HubSeason['status'], string> = {
  regular: 'Regular Season',
  playoffs: 'Playoffs',
  upcoming: 'Upcoming',
  preseason: 'Preseason',
  completed: 'Completed',
};

export function phaseLabel(status: HubSeason['status']): string {
  return PHASE_LABELS[status];
}
