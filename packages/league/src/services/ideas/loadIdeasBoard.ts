import type { Database } from '@endzone/database/types';
import { IDEAS_BOARD_SIZE } from '@endzone/shared/constants/ideas';
import type { BoardIdea } from '@endzone/shared/types/ideas';

import { selectBoard } from '../../repositories/ideas/ideaBoardRows';

export function loadIdeasBoard(db: Database, viewerId: string): Promise<BoardIdea[]> {
  return selectBoard(db, viewerId, IDEAS_BOARD_SIZE);
}
