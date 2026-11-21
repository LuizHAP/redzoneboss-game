'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { PlayerTip } from './components/playerTip/playerTip';
import { dotRadius, drawSketch } from './drawSketch';
import type { FieldPlayersProps } from './types';
import { useSketchClock } from './useSketchClock';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { sketchFrame } from '@game/lib/gamePlay/playSketch/sketchFrame';
import { REPLAY_FALLBACK_SIZE } from '@game/lib/gamePlay/replayFieldSize';

import { trackEvent } from '@/lib/analytics/trackEvent';

const HOVER_REACH = 6;
let hoverCounted = false;

/**
 * The play's 22 players and the ball, drawn on a canvas over the field from the server's sketch.
 * Hovering or tapping a player tells who he is.
 */
export function FieldPlayers({
  sketch,
  attacksRight,
  run,
  playKey,
  resting,
  colors,
  offenseTeamName,
  defenseTeamName,
}: FieldPlayersProps) {
  const [boxRef, { width, height }] = useElementSize<HTMLDivElement>(REPLAY_FALLBACK_SIZE);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moment = useSketchClock(run, playKey, resting);
  const frame = useMemo(
    () => sketchFrame(sketch, moment, attacksRight),
    [sketch, moment, attacksRight]
  );
  const [hoverId, setHoverId] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || width === 0 || height === 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawSketch(ctx, frame, { width, height, colors, hoverId, arc: height * 0.14 });
  }, [frame, width, height, colors, hoverId]);

  const pick = (clientX: number, clientY: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box || width === 0) return null;
    const x = clientX - box.left;
    const y = clientY - box.top;
    const reach = dotRadius(width) + HOVER_REACH;
    let best: { id: string; d: number } | null = null;
    for (const shown of frame.players) {
      const d = Math.hypot(shown.x * width - x, shown.y * height - y);
      if (d < reach && (!best || d < best.d)) best = { id: shown.player.id, d };
    }
    return best?.id ?? null;
  };
  const point = (clientX: number, clientY: number) => {
    const id = pick(clientX, clientY);
    if (id !== null && !hoverCounted) {
      hoverCounted = true;
      trackEvent('feature_used', { feature: 'live.player_hover' });
    }
    setHoverId(id);
  };

  const hovered = frame.players.find((p) => p.player.id === hoverId);
  return (
    <div
      ref={boxRef}
      data-testid="field-players"
      className="absolute inset-0"
      onMouseMove={(e) => point(e.clientX, e.clientY)}
      onMouseLeave={() => setHoverId(null)}
      onPointerDown={(e) => point(e.clientX, e.clientY)}
      style={{ cursor: hoverId === null ? 'default' : 'pointer' }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="The play's players on the field"
        className="h-full w-full"
      />
      {hovered && (
        <PlayerTip
          player={hovered.player}
          teamName={hovered.player.side === 'offense' ? offenseTeamName : defenseTeamName}
          left={hovered.x * width}
          top={hovered.y * height}
        />
      )}
    </div>
  );
}
