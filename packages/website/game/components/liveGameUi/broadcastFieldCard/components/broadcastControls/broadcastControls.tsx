import type { BroadcastControlsProps } from '../../types';
import { FastSimButton } from './components/fastSimButton/fastSimButton';

import type { SimulationSpeed } from '@game/lib/gamePlay/types';
import { GUIDED_GAME_TARGET } from '@game/lib/guidedGame/guidedGameSteps';

const NEXT_SPEED: Record<SimulationSpeed, SimulationSpeed> = {
  fast: 'detailed',
  detailed: 'fast',
  normal: 'detailed',
  instant: 'fast',
};
const QUIET =
  'h-9 rounded-md border border-broadcast-line bg-broadcast-raised font-display text-[13px] tracking-[0.1em] text-broadcast-ink hover:border-broadcast-amber disabled:opacity-50';

/**
 * The broadcast's controls: play and pause, the rest of the game at once, the speed. The game runs
 * one way: there is no stepping back or forth.
 */
export function BroadcastControls({
  isPlaying,
  isPaused,
  isLoading,
  isGameOver,
  inCeremony,
  speed,
  onStart,
  onPause,
  onResume,
  onSpeedChange,
  onSimulateInstantly,
  onOpenMenu,
}: BroadcastControlsProps) {
  const running = isPlaying && !isPaused && !isGameOver;
  const play = !isPlaying ? onStart : isPaused ? onResume : onPause;

  return (
    <div className="flex items-center gap-1.5" data-testid="broadcast-controls">
      <button
        type="button"
        onClick={play}
        disabled={isLoading || isGameOver || inCeremony}
        {...{ [GUIDED_GAME_TARGET]: 'snap' }}
        className="h-9 min-w-[76px] rounded-md bg-broadcast-live px-3 font-display text-sm tracking-[0.1em] text-white hover:bg-[#b91c1c] disabled:opacity-50"
      >
        {running ? 'PAUSE' : 'PLAY'}
      </button>
      {onSimulateInstantly && isPlaying && !isGameOver && !inCeremony && (
        <FastSimButton
          className={`${QUIET} px-3 font-semibold`}
          disabled={isLoading}
          running={running}
          onPause={onPause}
          onResume={onResume}
          onConfirm={onSimulateInstantly}
        />
      )}
      {onOpenMenu && !isGameOver && !inCeremony && (
        <button
          type="button"
          data-testid="open-menu-button"
          disabled={!isPlaying}
          onClick={onOpenMenu}
          className={`${QUIET} px-3 font-semibold max-sm:h-11`}
        >
          MENU
        </button>
      )}
      <button
        type="button"
        onClick={() => onSpeedChange(NEXT_SPEED[speed])}
        aria-label={`Speed: ${speed}. Switch to ${NEXT_SPEED[speed]}`}
        {...{ [GUIDED_GAME_TARGET]: 'speed' }}
        className={`${QUIET} px-2.5 tabular-nums`}
      >
        {speed.toUpperCase()}
      </button>
    </div>
  );
}
