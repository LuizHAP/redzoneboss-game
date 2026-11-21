import type { PlayerTipProps } from '../../types';

/** Who a player on the field is: number, name, position, rating and team. */
export function PlayerTip({ player, teamName, left, top }: PlayerTipProps) {
  return (
    <div
      role="tooltip"
      data-testid="player-tip"
      className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md bg-foreground px-2.5 py-1.5 text-[13px] leading-tight text-background shadow-lg"
      style={{ left, top, transform: 'translate(-50%, calc(-100% - 14px))' }}
    >
      <strong className="font-display text-[15px] tracking-wide">
        #{player.number} {player.name}
      </strong>
      <br />
      <span className="opacity-75">
        {player.position} · OVR {player.overall} · {teamName}
      </span>
    </div>
  );
}
