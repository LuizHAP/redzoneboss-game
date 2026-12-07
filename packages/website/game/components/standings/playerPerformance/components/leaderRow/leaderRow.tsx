import { LeaderRowLink } from './leaderRowLink';
import type { LeaderRowProps } from './types';

export function LeaderRow({ rowRef, ...props }: LeaderRowProps) {
  return (
    <li ref={rowRef}>
      <LeaderRowLink {...props} />
    </li>
  );
}
