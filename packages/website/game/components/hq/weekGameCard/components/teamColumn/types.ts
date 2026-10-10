import type { HubGameSide } from '@endzone/shared/types/hub';

export interface TeamColumnProps {
  side: HubGameSide;
  label: 'Home' | 'Away';
}
