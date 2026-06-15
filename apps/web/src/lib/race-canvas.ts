import type { Marble, TelemetryBlob, TelemetryFrame } from '@marble-circuit/shared-types';

export interface TrackPoint {
  x: number;
  y: number;
  t: number;
}

export interface ProjectedMarble {
  id: string;
  x: number;
  y: number;
  progress: number;
  speed: number;
  color: string;
  name: string;
  trail: { x: number; y: number }[];
}

const TRACK_LANE_WIDTH = 42;

export function buildCircuitPath(width: number, height: number): TrackPoint[] {
  const points: TrackPoint[] = [];
  const margin = 64;
  const usableH = height - margin * 2;
  const centerX = width / 2;

  for (let i = 0; i <= 120; i += 1) {
    const t = i / 120;
    const y = margin + t * usableH;
    const wave =
      Math.sin(t * Math.PI * 2.8) * (width * 0.22) +
      Math.sin(t * Math.PI * 6.2) * (width * 0.06);
    points.push({ x: centerX + wave, y, t });
  }
  return points;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function samplePath(path: TrackPoint[], progress: number): TrackPoint {
  const clamped = Math.max(0, Math.min(1, progress));
  const idx = clamped * (path.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(path.length - 1, lo + 1);
  const frac = idx - lo;
  const a = path[lo];
  const b = path[hi];
  return {
    x: lerp(a.x, b.x, frac),
    y: lerp(a.y, b.y, frac),
    t: lerp(a.t, b.t, frac),
  };
}

function pathTangent(path: TrackPoint[], progress: number): { nx: number; ny: number } {
  const eps = 0.002;
  const a = samplePath(path, progress - eps);
  const b = samplePath(path, progress + eps);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { nx: -dy / len, ny: dx / len };
}

export function projectMarbles(
  telemetry: TelemetryBlob,
  marbles: Marble[],
  frameIndex: number,
  path: TrackPoint[],
): ProjectedMarble[] {
  return marbles
    .map((marble) => {
      const frames = telemetry.marbles[marble.id];
      if (!frames?.length) return null;
      const idx = Math.min(frameIndex, frames.length - 1);
      const frame = frames[idx];
      const prev = frames[Math.max(0, idx - 1)];
      const progress = Math.min(1, frame.y / telemetry.trackLength);
      const center = samplePath(path, progress);
      const { nx, ny } = pathTangent(path, progress);
      const lateral = frame.x * 0.55;
      const x = center.x + nx * lateral;
      const y = center.y + ny * lateral;
      const speed = Math.hypot(frame.vx, frame.vy);
      const trail = frames
        .slice(Math.max(0, idx - 8), idx)
        .map((f) => {
          const p = Math.min(1, f.y / telemetry.trackLength);
          const c = samplePath(path, p);
          const tan = pathTangent(path, p);
          return { x: c.x + tan.nx * f.x * 0.55, y: c.y + tan.ny * f.x * 0.55 };
        });

      return {
        id: marble.id,
        x,
        y,
        progress,
        speed,
        color: marble.colorHex,
        name: marble.displayName,
        trail,
      };
    })
    .filter((m): m is ProjectedMarble => Boolean(m))
    .sort((a, b) => b.progress - a.progress);
}

function drawGlowLine(
  ctx: CanvasRenderingContext2D,
  path: TrackPoint[],
  color: string,
  width: number,
  alpha: number,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

export function drawRaceScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  path: TrackPoint[],
  marbles: ProjectedMarble[],
  progress: number,
  time: number,
) {
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0a0618');
  bg.addColorStop(0.45, '#12082a');
  bg.addColorStop(1, '#050510');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#9b59ff';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  const spot = ctx.createRadialGradient(width * 0.5, height * 0.15, 0, width * 0.5, height * 0.2, width * 0.6);
  spot.addColorStop(0, 'rgba(155, 89, 255, 0.18)');
  spot.addColorStop(1, 'transparent');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);

  const goldSpot = ctx.createRadialGradient(width * 0.8, height * 0.85, 0, width * 0.8, height * 0.85, width * 0.35);
  goldSpot.addColorStop(0, 'rgba(245, 197, 66, 0.12)');
  goldSpot.addColorStop(1, 'transparent');
  ctx.fillStyle = goldSpot;
  ctx.fillRect(0, 0, width, height);

  drawStartGate(ctx, path[0], time);
  drawTrack(ctx, path, progress);
  drawFinishLine(ctx, path[path.length - 1], time);

  for (const marble of [...marbles].reverse()) {
    drawMarble(ctx, marble, time);
  }
}

function drawStartGate(ctx: CanvasRenderingContext2D, start: TrackPoint, time: number) {
  const pulse = 0.6 + Math.sin(time * 0.004) * 0.4;
  ctx.save();
  ctx.translate(start.x, start.y - 28);
  ctx.strokeStyle = `rgba(245, 197, 66, ${0.35 + pulse * 0.25})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(0, 0, 18 + i * 8, 0, Math.PI * 1.6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(245, 197, 66, 0.85)';
  ctx.font = '600 11px Orbitron, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START', 0, 36);
  ctx.restore();
}

function drawTrack(ctx: CanvasRenderingContext2D, path: TrackPoint[], raceProgress: number) {
  const leftRail: TrackPoint[] = [];
  const rightRail: TrackPoint[] = [];

  path.forEach((p) => {
    const { nx, ny } = pathTangent(path, p.t);
    leftRail.push({ x: p.x + nx * TRACK_LANE_WIDTH, y: p.y + ny * TRACK_LANE_WIDTH, t: p.t });
    rightRail.push({ x: p.x - nx * TRACK_LANE_WIDTH, y: p.y - ny * TRACK_LANE_WIDTH, t: p.t });
  });

  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 20, 0.85)';
  ctx.beginPath();
  leftRail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  [...rightRail].reverse().forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const split = Math.floor(raceProgress * path.length);
  const litPath = path.slice(0, Math.max(2, split));
  const dimPath = path.slice(Math.max(0, split - 1));

  drawGlowLine(ctx, path, 'rgba(155, 89, 255, 0.15)', 24, 1);
  drawGlowLine(ctx, leftRail, 'rgba(57, 255, 136, 0.35)', 3, 1);
  drawGlowLine(ctx, rightRail, 'rgba(57, 255, 136, 0.35)', 3, 1);
  if (litPath.length > 2) {
    drawGlowLine(ctx, litPath, 'rgba(155, 89, 255, 0.55)', 4, 1);
    drawGlowLine(ctx, litPath, 'rgba(245, 197, 66, 0.35)', 12, 0.5);
  }
  if (dimPath.length > 1) {
    drawGlowLine(ctx, dimPath, 'rgba(100, 100, 140, 0.25)', 2, 1);
  }

  for (let i = 0; i < path.length; i += 12) {
    const p = path[i];
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#39ff88';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFinishLine(ctx: CanvasRenderingContext2D, finish: TrackPoint, time: number) {
  const { nx, ny } = { nx: 1, ny: 0 };
  const span = TRACK_LANE_WIDTH * 2.2;
  const x1 = finish.x + nx * span;
  const y1 = finish.y + ny * span;
  const x2 = finish.x - nx * span;
  const y2 = finish.y - ny * span;
  const shimmer = Math.sin(time * 0.008) * 0.15 + 0.85;

  ctx.save();
  ctx.strokeStyle = `rgba(245, 197, 66, ${shimmer})`;
  ctx.lineWidth = 4;
  ctx.shadowColor = '#f5c542';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = 10;
  ctx.globalAlpha = 0.35;
  for (let i = -4; i <= 4; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? '#f5c542' : '#1a1033';
    ctx.beginPath();
    ctx.moveTo(x1 + ny * i * 5, y1 - nx * i * 5);
    ctx.lineTo(x2 + ny * i * 5, y2 - nx * i * 5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMarble(ctx: CanvasRenderingContext2D, marble: ProjectedMarble, time: number) {
  const radius = 11 + Math.min(4, marble.speed * 0.015);

  if (marble.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    marble.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.lineTo(marble.x, marble.y);
    const grad = ctx.createLinearGradient(
      marble.trail[0].x,
      marble.trail[0].y,
      marble.x,
      marble.y,
    );
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, marble.color + 'aa');
    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 1.4;
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = marble.color;
  ctx.shadowBlur = 18 + marble.speed * 0.05;
  const body = ctx.createRadialGradient(
    marble.x - radius * 0.35,
    marble.y - radius * 0.35,
    radius * 0.1,
    marble.x,
    marble.y,
    radius,
  );
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.25, marble.color);
  body.addColorStop(1, '#0a0a12');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(marble.x, marble.y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '600 10px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 4;
  ctx.fillText(marble.name.split(' ')[0], marble.x, marble.y - radius - 8);
  ctx.restore();
}

export function getLeaderProgress(marbles: ProjectedMarble[]): number {
  if (!marbles.length) return 0;
  return marbles[0].progress;
}
