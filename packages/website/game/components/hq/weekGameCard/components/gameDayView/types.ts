import type { HubGame, HubWeekCard } from '@endzone/shared/types/hub';

export interface GameDayViewProps {
  game: HubGame;
  strength: HubWeekCard['strength'];
  divisionLabel: string | null;
  actionLabel: 'Play' | 'Resume' | 'Draft first';
  onOpenGame: (gameId: string) => void;
}
