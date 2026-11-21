import type { Frame } from '@game/lib/gamePlay/playSketch/sketchFrame';

export interface SketchColors {
  offense: string;
  defense: string;
}

export interface DrawOptions {
  width: number;
  height: number;
  colors: SketchColors;
  hoverId: string | null;
  /** The pitch the ball rises to at the top of a pass, in pixels */
  arc: number;
}

export function dotRadius(width: number): number {
  return Math.max(4.5, Math.min(11, width / 90));
}

function lastName(name: string): string {
  return name.split(' ').slice(-1)[0]!.toUpperCase();
}

function drawRoutes(ctx: CanvasRenderingContext2D, frame: Frame, o: DrawOptions) {
  for (const route of frame.routes) {
    ctx.save();
    ctx.strokeStyle = route.hot ? '#ffd60a' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = route.hot ? Math.max(2, o.width / 330) : Math.max(1, o.width / 620);
    ctx.setLineDash(route.hot ? [] : [5, 5]);
    ctx.lineCap = 'round';
    ctx.globalAlpha = route.hot ? 0.9 : 0.6;
    ctx.beginPath();
    route.points.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * o.width, y * o.height);
      else ctx.lineTo(x * o.width, y * o.height);
    });
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayers(ctx: CanvasRenderingContext2D, frame: Frame, o: DrawOptions) {
  const r = dotRadius(o.width);
  for (const { player, x, y } of frame.players) {
    const offense = player.side === 'offense';
    const hovered = player.id === o.hoverId;
    const cx = x * o.width;
    const cy = y * o.height;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, hovered ? r * 1.25 : r, 0, Math.PI * 2);
    ctx.fillStyle = offense ? o.colors.offense : '#ffffff';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = offense ? 1.5 : 2;
    ctx.strokeStyle = offense ? '#ffffff' : o.colors.defense;
    ctx.stroke();
    if (hovered) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.25 + 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (r >= 8) {
      ctx.fillStyle = offense ? '#ffffff' : o.colors.defense;
      ctx.font = `700 ${Math.round(r * 0.95)}px Oswald, 'Arial Narrow', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(player.number), cx, cy + 0.5);
    }
    ctx.restore();
  }
}

function drawBall(ctx: CanvasRenderingContext2D, frame: Frame, o: DrawOptions) {
  const { x, y, lift } = frame.ball;
  const length = Math.max(7, o.width / 75) * (1 + 0.6 * lift);
  if (lift > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x * o.width, y * o.height + 2, length / 2, length / 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x * o.width, y * o.height - lift * o.arc);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, length / 2, length / 3.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8b4513';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#f5f5f5';
  ctx.stroke();
  ctx.restore();
}

function drawLabels(ctx: CanvasRenderingContext2D, frame: Frame, o: DrawOptions) {
  const r = dotRadius(o.width);
  for (const id of frame.labelled) {
    const shown = frame.players.find((p) => p.player.id === id);
    if (!shown) continue;
    const text = `${shown.player.number} ${lastName(shown.player.name)}`;
    ctx.save();
    ctx.font = `600 ${Math.max(10, o.width / 95)}px Oswald, 'Arial Narrow', sans-serif`;
    const w = ctx.measureText(text).width + 12;
    const h = Math.max(16, o.width / 62);
    const cx = Math.min(o.width - w / 2 - 2, Math.max(w / 2 + 2, shown.x * o.width));
    const cy = shown.y * o.height - r - h / 2 - 6;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }
}

/** One frame of the play over the turf the DOM already drew. */
export function drawSketch(ctx: CanvasRenderingContext2D, frame: Frame, options: DrawOptions) {
  ctx.clearRect(0, 0, options.width, options.height);
  drawRoutes(ctx, frame, options);
  drawPlayers(ctx, frame, options);
  drawBall(ctx, frame, options);
  drawLabels(ctx, frame, options);
}
