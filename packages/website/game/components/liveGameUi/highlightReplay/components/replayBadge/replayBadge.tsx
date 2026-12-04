import type { ReplayLayerProps } from '../../types';
import { TeamLine } from '../teamLine/teamLine';
import type { TeamOf } from '../teamLine/types';

import { toScreen } from '@game/lib/gamePlay/replayGeometry';
import { markProgress } from '@game/lib/gamePlay/replayTimeline';
import type { TeamSide, WordPart } from '@game/lib/gamePlay/replayTypes';
import { inkOn } from '@game/lib/teamColor/inkOn';

// A logo stands as wide as two letters
function lengthOf(parts: WordPart[], teamOf: TeamOf): number {
  return parts.reduce((total, part) => {
    if (typeof part === 'string') return total + part.length;
    const team = teamOf(part.team);
    return total + ((team?.logoUrl ?? '') !== '' ? 2 : (team?.abbreviation.length ?? 0));
  }, 0);
}

/**
 * The badge over where the ball stopped, once it stops: rising 6 px as it comes in, below the spot
 * when there is no room above it, never past the field's ends.
 */
export function ReplayBadge({
  scene,
  time,
  size,
  scale,
  colorOf,
  parts,
  teamOf,
  team,
}: ReplayLayerProps & { parts: WordPart[]; teamOf: TeamOf; team: TeamSide | null }) {
  if (time < scene.stop) return null;

  const phone = scale < 1;
  const progress = markProgress(scene.stop, time);
  const last = scene.segments.at(-1);
  const end = last
    ? toScreen(last.to, size, scene.attacksRight)
    : { x: size.width / 2, y: size.height / 2 };
  // Its width as the design measured Oswald 600 caps; it only keeps the badge on the field
  const width = lengthOf(parts, teamOf) * (phone ? 6.6 : 7.8) + (phone ? 16 : 22);
  const left = Math.min(size.width - width / 2 - 4, Math.max(width / 2 + 4, end.x));
  const above = end.y > 34 * scale;
  const background = colorOf(team);
  const ink = inkOn(background);

  return (
    <div
      data-testid="replay-badge"
      aria-hidden="true"
      className="absolute whitespace-nowrap rounded border-[1.5px] border-white font-display font-semibold tracking-[0.06em] shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
      style={{
        left,
        top: above ? end.y - 14 * scale : end.y + 14 * scale,
        transform: `translate(-50%, ${above ? '-100%' : '0'}) translateY(${((1 - progress) * 6).toFixed(1)}px)`,
        opacity: progress,
        backgroundColor: background,
        color: ink,
        fontSize: phone ? 11 : 13,
        padding: phone ? '2px 6px' : '3px 9px',
      }}
    >
      <TeamLine parts={parts} teamOf={teamOf} />
    </div>
  );
}
