import type { Marble, TelemetryBlob } from '@marble-circuit/shared-types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MarblePose3D {
  id: string;
  position: Vec3;
  progress: number;
  speed: number;
  color: string;
  name: string;
}

const TRACK_POINTS = 160;

export function buildTrackSpline(): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i <= TRACK_POINTS; i += 1) {
    const t = i / TRACK_POINTS;
    const angle = t * Math.PI * 4.2;
    const radius = 18 - t * 4;
    const height = 28 - t * 52;
    const x = Math.cos(angle) * radius + Math.sin(t * Math.PI * 3) * 2.5;
    const z = Math.sin(angle) * radius + Math.cos(t * Math.PI * 2.4) * 2;
    const y = height + Math.sin(t * Math.PI * 6) * 1.2;
    points.push({ x, y, z });
  }
  return points;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleSpline(points: Vec3[], progress: number): Vec3 {
  const clamped = Math.max(0, Math.min(1, progress));
  const idx = clamped * (points.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(points.length - 1, lo + 1);
  const frac = idx - lo;
  const a = points[lo];
  const b = points[hi];
  return {
    x: lerp(a.x, b.x, frac),
    y: lerp(a.y, b.y, frac),
    z: lerp(a.z, b.z, frac),
  };
}

function splineTangent(points: Vec3[], progress: number): Vec3 {
  const eps = 0.003;
  const a = sampleSpline(points, progress - eps);
  const b = sampleSpline(points, progress + eps);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / len, y: dy / len, z: dz / len };
}

function lateralNormal(tangent: Vec3): Vec3 {
  const up = { x: 0, y: 1, z: 0 };
  const nx = tangent.y * up.z - tangent.z * up.y;
  const ny = tangent.z * up.x - tangent.x * up.z;
  const nz = tangent.x * up.y - tangent.y * up.x;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function projectMarbles3D(
  telemetry: TelemetryBlob,
  marbles: Marble[],
  frameIndex: number,
  spline: Vec3[],
): MarblePose3D[] {
  return marbles
    .map((marble) => {
      const frames = telemetry.marbles[marble.id];
      if (!frames?.length) return null;
      const idx = Math.min(frameIndex, frames.length - 1);
      const frame = frames[idx];
      const progress = Math.min(1, frame.y / telemetry.trackLength);
      const center = sampleSpline(spline, progress);
      const tangent = splineTangent(spline, progress);
      const normal = lateralNormal(tangent);
      const lateral = frame.x * 0.04;
      const position = {
        x: center.x + normal.x * lateral,
        y: center.y + normal.y * lateral * 0.35,
        z: center.z + normal.z * lateral,
      };
      const speed = Math.hypot(frame.vx, frame.vy);

      return {
        id: marble.id,
        position,
        progress,
        speed,
        color: marble.colorHex,
        name: marble.displayName,
      };
    })
    .filter((m): m is MarblePose3D => Boolean(m))
    .sort((a, b) => b.progress - a.progress);
}

export function getLeaderPose(poses: MarblePose3D[]): MarblePose3D | null {
  return poses[0] ?? null;
}
