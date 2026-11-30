import type { PointBucket, RankedUser } from '../../ranking/buildBoards/types';

export interface GroupBoardsInput {
  buckets: PointBucket[];
  /** The members the boards list; an admin member is not in it */
  users: Map<string, RankedUser>;
  ownerId: string;
  viewerId: string;
}
