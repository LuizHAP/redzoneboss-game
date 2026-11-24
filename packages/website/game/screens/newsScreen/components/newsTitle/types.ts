import type { NewsPlayer } from '@endzone/shared/types/news';

export interface NewsTitleProps {
  title: string;
  players?: NewsPlayer[] | undefined;
}
